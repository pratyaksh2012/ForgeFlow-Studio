import React, { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  inputLabel?: string;
  inputDefault?: string;
  inputPlaceholder?: string;
  onConfirm: (value?: string) => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  inputLabel,
  inputDefault = '',
  inputPlaceholder = '',
  onConfirm,
  onCancel,
}) => {
  const [val, setVal] = useState(inputDefault);

  useEffect(() => {
    if (open) setVal(inputDefault);
  }, [open, inputDefault]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-xl border ff-border ff-surface-elevated p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {danger && (
              <AlertTriangle className="h-5 w-5 text-red-500 shrink-0" aria-hidden="true" />
            )}
            <h2 className="text-base font-semibold ff-text">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close modal"
            className="rounded-md p-1 ff-text-subtle hover:ff-text ff-hover transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2.5 text-sm ff-text-muted leading-relaxed">{description}</p>

        {inputLabel !== undefined && (
          <div className="mt-4">
            <label className="block text-xs font-medium ff-text-muted mb-1.5">
              {inputLabel}
            </label>
            <input
              autoFocus
              type="text"
              value={val}
              placeholder={inputPlaceholder}
              onChange={(e) => setVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (!inputLabel || val.trim())) {
                  onConfirm(val.trim());
                }
              }}
              className="w-full rounded-lg border ff-border ff-bg px-3 py-2 text-sm ff-text"
            />
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border ff-border px-3.5 py-2 text-xs font-medium ff-text-muted ff-hover transition-colors whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(inputLabel !== undefined ? val.trim() : undefined)}
            disabled={inputLabel !== undefined && !val.trim()}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap disabled:opacity-40 ${
              danger
                ? 'bg-red-600 hover:bg-red-500'
                : 'bg-blue-600 hover:bg-blue-500'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
