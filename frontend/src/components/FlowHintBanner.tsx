import React from 'react';

type Props = {
  children: React.ReactNode;
  actionLabel: string;
  onAction: () => void;
};

/** 四步流程：缺上一步数据时的顶部提示条 */
export default function FlowHintBanner({ children, actionLabel, onAction }: Props) {
  return (
    <div
      className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-500/[0.08] px-4 py-3 text-sm text-amber-100/95"
      role="status"
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <span className="text-base flex-shrink-0" aria-hidden>
          💡
        </span>
        <div className="text-amber-50/90 leading-relaxed min-w-0">{children}</div>
      </div>
      <button
        type="button"
        onClick={onAction}
        className="flex-shrink-0 self-start sm:self-center rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 px-3.5 py-2 text-xs font-semibold text-amber-100 transition-colors"
      >
        {actionLabel}
      </button>
    </div>
  );
}
