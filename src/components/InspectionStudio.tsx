import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  ImagePlus,
  RefreshCw,
  Square,
  Upload,
} from 'lucide-react';
import { FRUIT_META } from '../lib/fruitMeta';
import { classifyImage, createThumbnailDataUrl } from '../lib/inference';
import type { ClassificationResult, ScanLogEntry } from '../lib/types';
import type { ModelStatus } from './Header';

interface InspectionStudioProps {
  modelStatus: ModelStatus;
  loadProgress: number;
  onRecordEntry: (entry: ScanLogEntry) => void;
  externalFileRequest: { file: File; source: 'upload' | 'paste'; seq: number } | null;
}

type InputMode = 'upload' | 'camera';

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const InspectionStudio: React.FC<InspectionStudioProps> = ({
  modelStatus,
  loadProgress,
  onRecordEntry,
  externalFileRequest,
}) => {
  const [mode, setMode] = useState<InputMode>('upload');
  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [result, setResult] = useState<ClassificationResult | null>(null);

  // Camera state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [autoScan, setAutoScan] = useState(false);
  const [lastLiveSource, setLastLiveSource] = useState<'camera' | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const scanningLockRef = useRef(false);

  const stopCamera = useCallback(() => {
    setAutoScan(false);
    setCameraActive(false);
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, [stopCamera]);

  const analyzeImageFile = useCallback(
    async (file: File, source: 'upload' | 'paste') => {
      if (!file.type.startsWith('image/')) {
        setAnalysisError('Chỉ hỗ trợ tệp hình ảnh (JPG, PNG, WebP).');
        return;
      }

      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      const nextUrl = URL.createObjectURL(file);
      previewUrlRef.current = nextUrl;
      setPreviewUrl(nextUrl);
      setLastLiveSource(null);
      setAnalysisError(null);
      setIsAnalyzing(true);

      try {
        const img = new Image();
        img.decoding = 'async';
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Không thể đọc dữ liệu ảnh.'));
          img.src = nextUrl;
        });

        const classification = await classifyImage(img);
        setResult(classification);

        const thumb = createThumbnailDataUrl(img);
        onRecordEntry({
          id: makeId(),
          timestamp: Date.now(),
          source,
          thumbnailDataUrl: thumb || nextUrl,
          topClass: classification.topClass,
          topScore: classification.topScore,
          isFresh: classification.isFresh,
          isLowConfidence: classification.isLowConfidence,
          latencyMs: classification.latencyMs,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Đã xảy ra lỗi khi phân tích hình ảnh.';
        setAnalysisError(message);
      } finally {
        setIsAnalyzing(false);
      }
    },
    [onRecordEntry]
  );

  // Handle global paste forwarded from App
  useEffect(() => {
    if (!externalFileRequest) return;
    if (mode === 'camera') {
      stopCamera();
      setMode('upload');
    }
    void analyzeImageFile(externalFileRequest.file, externalFileRequest.source);
  }, [externalFileRequest, mode, stopCamera, analyzeImageFile]);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    setAnalysisError(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Trình duyệt hiện tại không hỗ trợ truy cập camera.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 960 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      setCameraActive(true);

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setCameraError(
        'Không có quyền truy cập camera hoặc thiết bị chưa kết nối camera.'
      );
      setCameraActive(false);
    }
  }, []);

  const handleModeSwitch = (nextMode: InputMode) => {
    if (nextMode === mode) return;
    if (nextMode === 'upload') {
      stopCamera();
    } else {
      setAnalysisError(null);
      void startCamera();
    }
    setMode(nextMode);
  };

  const captureCameraFrame = useCallback(
    async (recordToLog: boolean) => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || scanningLockRef.current) return;

      scanningLockRef.current = true;
      if (recordToLog) setIsAnalyzing(true);
      setAnalysisError(null);

      try {
        const classification = await classifyImage(video);
        setResult(classification);
        setLastLiveSource('camera');

        if (recordToLog) {
          const thumb = createThumbnailDataUrl(video);
          onRecordEntry({
            id: makeId(),
            timestamp: Date.now(),
            source: 'camera',
            thumbnailDataUrl: thumb,
            topClass: classification.topClass,
            topScore: classification.topScore,
            isFresh: classification.isFresh,
            isLowConfidence: classification.isLowConfidence,
            latencyMs: classification.latencyMs,
          });
        }
      } catch (err) {
        if (recordToLog) {
          setAnalysisError(
            err instanceof Error ? err.message : 'Không thể phân tích khung hình camera.'
          );
        }
      } finally {
        scanningLockRef.current = false;
        if (recordToLog) setIsAnalyzing(false);
      }
    },
    [onRecordEntry]
  );

  // Continuous auto-scan interval (every 800ms)
  useEffect(() => {
    if (!autoScan || !cameraActive || modelStatus !== 'ready') return;
    const timer = window.setInterval(() => {
      void captureCameraFrame(false);
    }, 800);
    return () => window.clearInterval(timer);
  }, [autoScan, cameraActive, modelStatus, captureCameraFrame]);

  const handleSaveCurrentCameraSnapshot = () => {
    const video = videoRef.current;
    if (!video || !result || video.readyState < 2) return;
    const thumb = createThumbnailDataUrl(video);
    onRecordEntry({
      id: makeId(),
      timestamp: Date.now(),
      source: 'camera',
      thumbnailDataUrl: thumb,
      topClass: result.topClass,
      topScore: result.topScore,
      isFresh: result.isFresh,
      isLowConfidence: result.isLowConfidence,
      latencyMs: result.latencyMs,
    });
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void analyzeImageFile(file, 'upload');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void analyzeImageFile(file, 'upload');
    }
    e.target.value = '';
  };

  const topMeta = result ? FRUIT_META[result.topClass] : null;

  return (
    <section
      id="kiem-dinh"
      aria-labelledby="studio-heading"
      className="scroll-mt-24 pt-10 sm:pt-14 lg:pt-16"
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left 5 columns: Editorial lead & model scope */}
        <div className="lg:col-span-5 lg:pt-2">
          <div className="inline-flex items-center gap-2 border-b border-[var(--border-hairline)] pb-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
            <span>Phân tích thị giác trên trình duyệt</span>
            <span>·</span>
            <span>MobileNetV3</span>
          </div>

          <h1
            id="studio-heading"
            className="font-editorial mt-5 text-[2.45rem] leading-[1.06] font-medium text-[var(--ink-primary)] sm:text-[3.15rem] lg:text-[3.45rem]"
          >
            Kiểm định độ tươi trước khi bỏ vào giỏ.
          </h1>

          <p className="mt-5 max-w-[54ch] text-[15px] leading-[1.7] text-[var(--ink-secondary)] sm:text-base">
            Chụp nhanh hoặc tải ảnh trái cây tại quầy hàng để nhận diện dấu hiệu thâm nhũn, quá lứa hoặc đạt chuẩn tươi cho ba nhóm quả phổ biến: táo, chuối và cam. Toàn bộ quá trình suy luận chạy trực tiếp trên thiết bị qua WebAssembly.
          </p>

          {/* Compact specification block */}
          <dl className="mt-8 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)] text-sm">
            <div className="flex items-baseline justify-between gap-4 py-3">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                Nhóm hỗ trợ
              </dt>
              <dd className="text-right font-medium text-[var(--ink-primary)]">
                Táo · Chuối · Cam (6 trạng thái)
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-3">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                Xử lý dữ liệu
              </dt>
              <dd className="text-right text-[var(--ink-secondary)]">
                Cục bộ 100% — không gửi ảnh lên máy chủ
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-3">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                Thao tác nhanh
              </dt>
              <dd className="text-right font-mono text-xs text-[var(--ink-secondary)]">
                Kéo thả · Chọn tệp · Ctrl+V · Camera
              </dd>
            </div>
          </dl>

          {modelStatus === 'loading' && (
            <div className="mt-6 border border-[var(--border-hairline)] bg-[var(--bg-plate)] p-4">
              <div className="flex items-center justify-between font-mono text-xs text-[var(--ink-secondary)]">
                <span>Đang nạp trọng số mô hình (16.1 MB)</span>
                <span className="tabular-nums">{loadProgress}%</span>
              </div>
              <div className="mt-2.5 h-1 w-full overflow-hidden bg-[var(--bg-stone)]">
                <div
                  className="h-full bg-[var(--accent-fresh)] transition-all duration-200 ease-editorial"
                  style={{ width: `${Math.max(loadProgress, 6)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Right 7 columns: Inspection Plate */}
        <div className="lg:col-span-7">
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-plate)]">
            {/* Plate toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-4 py-3 sm:px-5">
              <div className="flex items-center gap-1.5" role="tablist" aria-label="Nguồn ảnh">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'upload'}
                  onClick={() => handleModeSwitch('upload')}
                  className={`inline-flex cursor-pointer items-center gap-2 border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ease-editorial focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fresh)] ${
                    mode === 'upload'
                      ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-plate)]'
                      : 'border-[var(--border-hairline)] bg-transparent text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Ảnh tải lên</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'camera'}
                  onClick={() => handleModeSwitch('camera')}
                  className={`inline-flex cursor-pointer items-center gap-2 border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ease-editorial focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fresh)] ${
                    mode === 'camera'
                      ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-plate)]'
                      : 'border-[var(--border-hairline)] bg-transparent text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Camera trực tiếp</span>
                </button>
              </div>

              {mode === 'upload' && previewUrl && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex cursor-pointer items-center gap-1.5 border border-[var(--border-hairline)] px-2.5 py-1 text-xs text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fresh)]"
                >
                  <RefreshCw className="h-3 w-3" strokeWidth={1.5} />
                  <span>Đổi ảnh khác</span>
                </button>
              )}
            </div>

            {/* Viewport area */}
            <div className="p-4 sm:p-5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
                aria-label="Chọn tệp ảnh trái cây"
              />

              {mode === 'upload' ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => {
                    if (!previewUrl) fileInputRef.current?.click();
                  }}
                  role={!previewUrl ? 'button' : undefined}
                  tabIndex={!previewUrl ? 0 : undefined}
                  onKeyDown={(e) => {
                    if (!previewUrl && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`relative flex min-h-[280px] flex-col items-center justify-center border transition-colors duration-200 ease-editorial sm:min-h-[320px] ${
                    previewUrl
                      ? 'border-[var(--border-hairline)] bg-[var(--bg-stone)]/45'
                      : isDragging
                        ? 'cursor-pointer border-[var(--accent-fresh)] bg-[var(--accent-fresh-soft)]'
                        : 'cursor-pointer border-dashed border-[var(--border-strong)] bg-[var(--bg-paper)]/65 hover:border-[var(--ink-primary)]'
                  }`}
                >
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Mẫu trái cây đang kiểm định"
                      className="max-h-[340px] w-full object-contain"
                    />
                  ) : (
                    <div className="px-6 py-10 text-center">
                      <div className="mx-auto flex h-11 w-11 items-center justify-center border border-[var(--border-hairline)] bg-[var(--bg-plate)] text-[var(--ink-primary)]">
                        <ImagePlus className="h-5 w-5" strokeWidth={1.5} />
                      </div>
                      <p className="mt-4 text-sm font-medium text-[var(--ink-primary)]">
                        Kéo thả ảnh vào khung này hoặc nhấn để chọn tệp
                      </p>
                      <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                        Có thể dán ảnh trực tiếp từ bộ nhớ tạm bằng tổ hợp phím Ctrl+V
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="relative flex min-h-[280px] items-center justify-center overflow-hidden border border-[var(--border-hairline)] bg-[#141412] sm:min-h-[320px]">
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className={`max-h-[340px] w-full object-contain ${
                        cameraActive ? 'block' : 'hidden'
                      }`}
                    />
                    {/* Center crop guide */}
                    {cameraActive && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute h-48 w-48 border border-white/45 sm:h-56 sm:w-56"
                      />
                    )}
                    {!cameraActive && (
                      <div className="px-6 py-10 text-center text-[#f7f5f0]">
                        <p className="text-sm">
                          {cameraError ?? 'Đang chờ cấp quyền camera...'}
                        </p>
                        {cameraError && (
                          <button
                            type="button"
                            onClick={() => void startCamera()}
                            className="mt-3 cursor-pointer border border-white/30 px-3 py-1.5 text-xs text-white transition-colors hover:bg-white/10"
                          >
                            Thử kết nối lại
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {cameraActive && (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={modelStatus !== 'ready' || isAnalyzing}
                          onClick={() => void captureCameraFrame(true)}
                          className="inline-flex cursor-pointer items-center gap-2 bg-[var(--accent-fresh)] px-4 py-2 text-xs font-medium text-[#fdfcf9] transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fresh)]"
                        >
                          <Camera className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span>Chụp & lưu kết quả</span>
                        </button>

                        <button
                          type="button"
                          disabled={modelStatus !== 'ready'}
                          onClick={() => setAutoScan((prev) => !prev)}
                          className={`inline-flex cursor-pointer items-center gap-2 border px-3.5 py-2 text-xs font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-primary)] ${
                            autoScan
                              ? 'border-[var(--accent-rotten)] bg-[var(--accent-rotten-soft)] text-[var(--accent-rotten)]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          {autoScan ? (
                            <>
                              <Square className="h-3 w-3" strokeWidth={1.75} />
                              <span>Dừng quét liên tục</span>
                            </>
                          ) : (
                            <span>Quét liên tục (0.8s)</span>
                          )}
                        </button>
                      </div>

                      {autoScan && result && lastLiveSource === 'camera' && (
                        <button
                          type="button"
                          onClick={handleSaveCurrentCameraSnapshot}
                          className="inline-flex cursor-pointer items-center gap-1.5 border border-[var(--border-hairline)] px-3 py-1.5 text-xs text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span>Ghi vào nhật ký</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Error feedback */}
              {analysisError && (
                <div
                  role="alert"
                  className="mt-4 border border-[var(--accent-rotten)]/30 bg-[var(--accent-rotten-soft)] px-4 py-3 text-sm text-[var(--accent-rotten)]"
                >
                  {analysisError}
                </div>
              )}

              {/* Loading skeleton */}
              {isAnalyzing && (
                <div className="mt-5 space-y-3 border-t border-[var(--border-hairline)] pt-5">
                  <div className="skeleton-shimmer h-4 w-32" />
                  <div className="skeleton-shimmer h-8 w-56" />
                  <div className="skeleton-shimmer h-14 w-full" />
                </div>
              )}

              {/* Diagnostic Result Readout */}
              {!isAnalyzing && result && topMeta && (
                <div className="mt-5 border-t border-[var(--border-hairline)] pt-5 animate-reveal">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider ${
                            result.isFresh
                              ? 'bg-[var(--accent-fresh-soft)] text-[var(--accent-fresh)]'
                              : 'bg-[var(--accent-rotten-soft)] text-[var(--accent-rotten)]'
                          }`}
                        >
                          {topMeta.verdictTitle}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                          {result.latencyMs.toFixed(0)} ms
                        </span>
                      </div>

                      <h3 className="font-editorial mt-2 text-3xl font-medium text-[var(--ink-primary)]">
                        {topMeta.labelVi}
                      </h3>
                    </div>

                    <div className="text-left sm:text-right">
                      <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                        Độ tin cậy
                      </div>
                      <div
                        className={`font-mono text-3xl font-medium tabular-nums ${
                          result.isLowConfidence
                            ? 'text-[var(--accent-ochre)]'
                            : result.isFresh
                              ? 'text-[var(--accent-fresh)]'
                              : 'text-[var(--accent-rotten)]'
                        }`}
                      >
                        {(result.topScore * 100).toFixed(1)}%
                      </div>
                    </div>
                  </div>

                  {result.isLowConfidence && (
                    <div className="mt-4 flex items-start gap-2.5 border border-[var(--accent-ochre)]/35 bg-[var(--accent-ochre-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-[#7c5310]">
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-ochre)]"
                        strokeWidth={1.5}
                      />
                      <span>
                        Độ tin cậy dưới 60% — ảnh thiếu sáng, nền quá rối hoặc vật thể không thuộc ba nhóm Táo, Chuối, Cam. Hãy chụp gần hơn trên nền trung tính.
                      </span>
                    </div>
                  )}

                  <p className="mt-3.5 max-w-[60ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {topMeta.summary}
                  </p>

                  {/* 6-class probability breakdown */}
                  <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
                    <div className="mb-2.5 flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                      <span>Phân bố xác suất 6 lớp</span>
                      <span>Tỷ lệ</span>
                    </div>
                    <div className="space-y-2">
                      {result.probabilities.map((item, idx) => {
                        const meta = FRUIT_META[item.className];
                        const pct = item.probability * 100;
                        const isTop = idx === 0;
                        return (
                          <div
                            key={item.className}
                            className="grid grid-cols-[150px_1fr_54px] items-center gap-3 text-xs sm:grid-cols-[180px_1fr_58px]"
                          >
                            <span
                              className={`truncate ${
                                isTop
                                  ? 'font-medium text-[var(--ink-primary)]'
                                  : 'text-[var(--ink-secondary)]'
                              }`}
                            >
                              {meta.labelVi}
                            </span>
                            <div className="h-1.5 w-full bg-[var(--bg-stone)]">
                              <div
                                className={`h-full transition-all duration-300 ease-editorial ${
                                  isTop
                                    ? meta.status === 'fresh'
                                      ? 'bg-[var(--accent-fresh)]'
                                      : 'bg-[var(--accent-rotten)]'
                                    : 'bg-[var(--ink-muted)]/45'
                                }`}
                                style={{ width: `${Math.max(pct, 0.8)}%` }}
                              />
                            </div>
                            <span className="text-right font-mono text-[11px] text-[var(--ink-secondary)] tabular-nums">
                              {pct.toFixed(1)}%
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Practical tips */}
                  <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                      Khuyến nghị chọn mua & bảo quản
                    </div>
                    <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {topMeta.tips.map((tip) => (
                        <li key={tip} className="flex items-start gap-2.5">
                          <span
                            className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--ink-primary)]"
                            aria-hidden="true"
                          />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
