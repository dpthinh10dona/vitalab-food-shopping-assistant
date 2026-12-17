import React, { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { FRUIT_META } from '../lib/fruitMeta';
import type { ScanLogEntry } from '../lib/types';

interface SessionLogProps {
  entries: ScanLogEntry[];
  onClear: () => void;
}

type FilterMode = 'all' | 'fresh' | 'rotten';

function formatTime(timestamp: number): string {
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(timestamp));
}

function sourceLabel(source: ScanLogEntry['source']): string {
  if (source === 'camera') return 'Camera';
  if (source === 'paste') return 'Dán ảnh';
  return 'Tải tệp';
}

export const SessionLog: React.FC<SessionLogProps> = ({ entries, onClear }) => {
  const [filter, setFilter] = useState<FilterMode>('all');

  const stats = useMemo(() => {
    const total = entries.length;
    const fresh = entries.filter((e) => e.isFresh).length;
    const rotten = total - fresh;
    return { total, fresh, rotten };
  }, [entries]);

  const filteredEntries = useMemo(() => {
    if (filter === 'fresh') return entries.filter((e) => e.isFresh);
    if (filter === 'rotten') return entries.filter((e) => !e.isFresh);
    return entries;
  }, [entries, filter]);

  return (
    <section id="lich-su" aria-labelledby="session-log-heading" className="scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-4 border-t border-[var(--ink-primary)] pt-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
            Biên bản phiên mua sắm
          </p>
          <h2
            id="session-log-heading"
            className="font-editorial mt-1.5 text-2xl font-medium text-[var(--ink-primary)] sm:text-3xl"
          >
            Nhật ký kiểm định
          </h2>
        </div>

        {entries.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex cursor-pointer items-center gap-1.5 border border-[var(--border-hairline)] bg-[var(--bg-plate)] px-3 py-1.5 text-xs text-[var(--ink-secondary)] transition-colors duration-150 ease-editorial hover:border-[var(--accent-rotten)]/40 hover:text-[var(--accent-rotten)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-primary)]"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Xóa nhật ký</span>
          </button>
        )}
      </div>

      {/* Summary counters */}
      <div className="mt-6 grid grid-cols-3 border border-[var(--border-hairline)] bg-[var(--bg-plate)]">
        <div className="border-r border-[var(--border-hairline)] px-4 py-3.5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
            Tổng đã quét
          </div>
          <div className="mt-1 font-mono text-2xl font-medium text-[var(--ink-primary)] tabular-nums">
            {stats.total}
          </div>
        </div>
        <div className="border-r border-[var(--border-hairline)] px-4 py-3.5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-fresh)]">
            Tươi đạt chuẩn
          </div>
          <div className="mt-1 font-mono text-2xl font-medium text-[var(--accent-fresh)] tabular-nums">
            {stats.fresh}
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-rotten)]">
            Cần loại bỏ
          </div>
          <div className="mt-1 font-mono text-2xl font-medium text-[var(--accent-rotten)] tabular-nums">
            {stats.rotten}
          </div>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="mt-5 flex items-center gap-2">
        {(
          [
            { id: 'all', label: `Tất cả (${stats.total})` },
            { id: 'fresh', label: `Tươi (${stats.fresh})` },
            { id: 'rotten', label: `Hỏng (${stats.rotten})` },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`cursor-pointer border px-3 py-1 font-mono text-xs transition-colors duration-150 ease-editorial focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fresh)] ${
                active
                  ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-plate)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-plate)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Log list */}
      {filteredEntries.length === 0 ? (
        <div className="mt-5 border border-dashed border-[var(--border-hairline)] bg-[var(--bg-plate)]/50 px-5 py-10 text-center">
          <p className="text-sm text-[var(--ink-secondary)]">
            {entries.length === 0
              ? 'Chưa có mẫu nào được ghi nhận trong phiên này. Ảnh kiểm định sẽ tự động lưu tại trình duyệt.'
              : 'Không có mẫu nào khớp với bộ lọc đang chọn.'}
          </p>
        </div>
      ) : (
        <ul className="mt-5 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
          {filteredEntries.map((entry) => {
            const meta = FRUIT_META[entry.topClass];
            const pct = (entry.topScore * 100).toFixed(1);
            return (
              <li
                key={entry.id}
                className="flex items-center justify-between gap-4 py-3.5 animate-reveal"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <img
                    src={entry.thumbnailDataUrl}
                    alt={meta.labelVi}
                    className="h-12 w-12 shrink-0 border border-[var(--border-hairline)] object-cover"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium text-[var(--ink-primary)]">
                        {meta.labelVi}
                      </span>
                      <span
                        className={`inline-block px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                          entry.isFresh
                            ? 'bg-[var(--accent-fresh-soft)] text-[var(--accent-fresh)]'
                            : 'bg-[var(--accent-rotten-soft)] text-[var(--accent-rotten)]'
                        }`}
                      >
                        {entry.isFresh ? 'Đạt chuẩn' : 'Loại bỏ'}
                      </span>
                      {entry.isLowConfidence && (
                        <span className="bg-[var(--accent-ochre-soft)] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--accent-ochre)]">
                          Độ tin cậy thấp
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-2.5 font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                      <span>{formatTime(entry.timestamp)}</span>
                      <span>·</span>
                      <span>{sourceLabel(entry.source)}</span>
                      <span>·</span>
                      <span>{entry.latencyMs.toFixed(0)} ms</span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right font-mono">
                  <div className="text-sm font-medium text-[var(--ink-primary)] tabular-nums">
                    {pct}%
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                    tin cậy
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
