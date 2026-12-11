import React from 'react';
import { AlertTriangle, ShieldAlert, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  severity: 'WARNING' | 'CRITICAL';
  summary: string;
  consequences: { label: string; value: string; tone?: 'neutral' | 'warn' | 'danger' }[];
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  severity,
  summary,
  consequences,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-lg border border-[#232B3A] bg-[#141923] text-[#F4F6F9] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#232B3A] px-5 py-4">
          <div className="flex items-center gap-3">
            {severity === 'CRITICAL' ? (
              <ShieldAlert className="h-5 w-5 text-[#FF2E4C]" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-[#FFB800]" aria-hidden="true" />
            )}
            <h2 id="confirm-modal-title" className="font-display text-xl font-semibold tracking-wide">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="flex h-9 w-9 items-center justify-center border border-[#232B3A] text-[#8E9BAE] hover:border-[#3A465E] hover:text-[#F4F6F9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <p className="text-sm leading-relaxed text-[#CBD5E1]">{summary}</p>

          <div className="divide-y divide-[#232B3A] border border-[#232B3A] bg-[#0B0E14]">
            {consequences.map((c, idx) => (
              <div key={idx} className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                <span className="text-[#8E9BAE]">{c.label}</span>
                <span
                  className={`font-mono-tabular font-semibold ${
                    c.tone === 'danger'
                      ? 'text-[#FF2E4C]'
                      : c.tone === 'warn'
                        ? 'text-[#FFB800]'
                        : 'text-[#F4F6F9]'
                  }`}
                >
                  {c.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#232B3A] px-5 py-4">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[40px] border border-[#232B3A] bg-[#0B0E14] px-4 py-2 text-sm font-medium text-[#CBD5E1] hover:border-[#3A465E] hover:text-[#F4F6F9] whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[40px] px-4 py-2 text-sm font-semibold text-[#0B0E14] whitespace-nowrap ${
              severity === 'CRITICAL'
                ? 'bg-[#FF2E4C] text-white hover:bg-[#E11D48]'
                : 'bg-[#FFB800] text-[#0B0E14] hover:bg-[#F59E0B]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
