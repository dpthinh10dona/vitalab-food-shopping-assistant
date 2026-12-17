import React from 'react';
import { FIELD_NOTES } from '../lib/fruitMeta';

export const FieldNotes: React.FC = () => {
  return (
    <aside id="so-tay" aria-labelledby="field-notes-heading" className="scroll-mt-24">
      <div className="border-t border-[var(--ink-primary)] pt-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
          Tham chiếu thực địa
        </p>
        <h2
          id="field-notes-heading"
          className="font-editorial mt-1.5 text-2xl font-medium text-[var(--ink-primary)] sm:text-3xl"
        >
          Sổ tay chọn quả tại sạp
        </h2>
        <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
          Đối chiếu cảm quan bằng tay và mắt trước khi đưa quả vào ống kính kiểm định, đặc biệt với những lô trái cây mới nhập kho lạnh.
        </p>
      </div>

      <div className="mt-8 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
        {FIELD_NOTES.map((note, idx) => (
          <article key={note.fruit} className="py-5">
            <div className="flex items-baseline justify-between gap-4">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                  0{idx + 1}
                </span>
                <h3 className="font-editorial text-xl font-medium text-[var(--ink-primary)]">
                  {note.fruit}
                </h3>
              </div>
              <span className="font-serif text-xs italic text-[var(--ink-muted)]">
                {note.latin}
              </span>
            </div>

            <dl className="mt-3.5 space-y-2 text-sm leading-relaxed">
              <div className="grid grid-cols-[92px_1fr] gap-3">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                  Điểm soi
                </dt>
                <dd className="text-[var(--ink-primary)]">{note.keyCheck}</dd>
              </div>
              <div className="grid grid-cols-[92px_1fr] gap-3">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-fresh)]">
                  Đạt chuẩn
                </dt>
                <dd className="text-[var(--ink-secondary)]">{note.goodSign}</dd>
              </div>
              <div className="grid grid-cols-[92px_1fr] gap-3">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-rotten)]">
                  Nên tránh
                </dt>
                <dd className="text-[var(--ink-secondary)]">{note.avoidSign}</dd>
              </div>
              <div className="grid grid-cols-[92px_1fr] gap-3">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                  Bảo quản
                </dt>
                <dd className="text-[var(--ink-secondary)]">{note.storageNote}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </aside>
  );
};
