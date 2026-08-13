"use client";

interface TransactionExpiredModalProps {
  open: boolean;
  onReload: () => void;
}

export function TransactionExpiredModal({
  open,
  onReload,
}: TransactionExpiredModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transaction-expired-title"
    >
      <div className="w-full max-w-md rounded-lg border border-navy-card bg-navy-surface p-6 shadow-xl">
        <h2
          id="transaction-expired-title"
          className="font-display text-lg font-semibold text-white"
        >
          Your transaction has expired
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          The tickets you selected are no longer in your basket, but may still
          be available to purchase.
        </p>
        <button
          type="button"
          onClick={onReload}
          className="mt-6 w-full rounded bg-navy-card px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          Reload
        </button>
      </div>
    </div>
  );
}
