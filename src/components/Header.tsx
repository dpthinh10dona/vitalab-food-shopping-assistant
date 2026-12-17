import React from 'react';

export type ModelStatus = 'idle' | 'loading' | 'ready' | 'error';

interface HeaderProps {
  modelStatus: ModelStatus;
  loadProgress: number;
  modelError: string | null;
  onRetryLoad: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  modelStatus,
  loadProgress,
  modelError,
  onRetryLoad,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-paper)]/92 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-5 py-3.5 sm:px-8 lg:px-12">
        <a
          href="#top"
          className="group inline-flex items-baseline gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-fresh)]"
        >
          <span className="font-editorial text-2xl font-medium tracking-tight text-[var(--ink-primary)]">
            VitaLab
          </span>
          <span className="hidden text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)] sm:inline">
            Kiểm định nông sản
          </span>
        </a>

        <nav
          aria-label="Điều hướng chính"
          className="hidden items-center gap-7 text-sm text-[var(--ink-secondary)] md:flex"
        >
          <a
            href="#kiem-dinh"
            className="transition-colors duration-150 ease-editorial hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-fresh)]"
          >
            Kiểm định
          </a>
          <a
            href="#lich-su"
            className="transition-colors duration-150 ease-editorial hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-fresh)]"
          >
            Lịch sử phiên
          </a>
          <a
            href="#so-tay"
            className="transition-colors duration-150 ease-editorial hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-fresh)]"
          >
            Sổ tay chọn quả
          </a>
        </nav>

        <div className="flex items-center gap-3">
          {modelStatus === 'ready' && (
            <div
              className="inline-flex items-center gap-2 border border-[var(--border-hairline)] bg-[var(--bg-plate)] px-2.5 py-1 text-xs text-[var(--ink-secondary)]"
              title="Mô hình MobileNetV3 đã sẵn sàng trên trình duyệt"
            >
              <span
                className="h-1.5 w-1.5 rounded-full bg-[var(--accent-fresh)]"
                aria-hidden="true"
              />
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-fresh)]">
                ONNX Sẵn sàng
              </span>
            </div>
          )}

          {(modelStatus === 'loading' || modelStatus === 'idle') && (
            <div
              className="inline-flex items-center gap-2 border border-[var(--border-hairline)] bg-[var(--bg-plate)] px-2.5 py-1 text-xs text-[var(--ink-secondary)]"
              aria-live="polite"
            >
              <span
                className="h-1.5 w-1.5 rounded-full bg-[var(--accent-ochre)]"
                aria-hidden="true"
              />
              <span className="font-mono text-[11px] tabular-nums">
                Đang nạp mô hình {loadProgress > 0 ? `${loadProgress}%` : '...'}
              </span>
            </div>
          )}

          {modelStatus === 'error' && (
            <button
              type="button"
              onClick={onRetryLoad}
              title={modelError ?? 'Không thể tải mô hình'}
              className="inline-flex cursor-pointer items-center gap-2 border border-[var(--accent-rotten)]/30 bg-[var(--accent-rotten-soft)] px-2.5 py-1 font-mono text-[11px] text-[var(--accent-rotten)] transition-colors duration-150 hover:bg-[var(--accent-rotten)]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-rotten)]"
            >
              Lỗi nạp mô hình — Thử lại
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
