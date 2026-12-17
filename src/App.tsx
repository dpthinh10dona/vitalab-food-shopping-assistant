import { useCallback, useEffect, useState } from 'react';
import { FieldNotes } from './components/FieldNotes';
import { Header, type ModelStatus } from './components/Header';
import { InspectionStudio } from './components/InspectionStudio';
import { SessionLog } from './components/SessionLog';
import { loadModel } from './lib/inference';
import type { ScanLogEntry } from './lib/types';

const STORAGE_KEY = 'vitalab.sessionLog.v1';
const MAX_LOG_ITEMS = 30;

function readStoredLogs(): ScanLogEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as ScanLogEntry[]) : [];
  } catch {
    return [];
  }
}

export function App() {
  const [modelStatus, setModelStatus] = useState<ModelStatus>('idle');
  const [loadProgress, setLoadProgress] = useState(0);
  const [modelError, setModelError] = useState<string | null>(null);
  const [entries, setEntries] = useState<ScanLogEntry[]>(() => readStoredLogs());
  const [externalFileRequest, setExternalFileRequest] = useState<{
    file: File;
    source: 'upload' | 'paste';
    seq: number;
  } | null>(null);

  const initModel = useCallback(async () => {
    setModelStatus('loading');
    setModelError(null);
    setLoadProgress(0);

    try {
      await loadModel((loaded, total) => {
        if (total > 0) {
          setLoadProgress(Math.min(100, Math.round((loaded / total) * 100)));
        }
      });
      setLoadProgress(100);
      setModelStatus('ready');
    } catch (err) {
      setModelStatus('error');
      setModelError(err instanceof Error ? err.message : 'Lỗi tải mô hình ONNX');
    }
  }, []);

  useEffect(() => {
    void initModel();
  }, [initModel]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [entries]);

  // Global clipboard paste listener for instant inspection
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            setExternalFileRequest({
              file,
              source: 'paste',
              seq: Date.now(),
            });
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  const handleRecordEntry = useCallback((entry: ScanLogEntry) => {
    setEntries((prev) => [entry, ...prev].slice(0, MAX_LOG_ITEMS));
  }, []);

  const handleClearLog = useCallback(() => {
    setEntries([]);
  }, []);

  return (
    <div id="top" className="min-h-screen bg-[var(--bg-paper)] text-[var(--ink-primary)]">
      <Header
        modelStatus={modelStatus}
        loadProgress={loadProgress}
        modelError={modelError}
        onRetryLoad={() => void initModel()}
      />

      <main className="mx-auto max-w-[1320px] px-5 pb-24 sm:px-8 lg:px-12">
        <InspectionStudio
          modelStatus={modelStatus}
          loadProgress={loadProgress}
          onRecordEntry={handleRecordEntry}
          externalFileRequest={externalFileRequest}
        />

        <div className="mt-24 grid grid-cols-1 gap-14 lg:mt-32 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <SessionLog entries={entries} onClear={handleClearLog} />
          </div>
          <div className="lg:col-span-5">
            <FieldNotes />
          </div>
        </div>
      </main>

      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-paper)]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-5 py-6 text-xs text-[var(--ink-muted)] sm:px-8 lg:px-12">
          <div className="flex items-center gap-3">
            <span className="font-editorial text-base text-[var(--ink-primary)]">VitaLab</span>
            <span>·</span>
            <span>Trợ lý kiểm định nông sản chạy cục bộ bằng ONNX Runtime Web</span>
          </div>
          <div className="font-mono text-[11px]">
            mobilenetv3_large_100 · 224×224 · 6 classes
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
