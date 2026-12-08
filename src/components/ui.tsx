import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { hapticLight } from '../lib/telegram';

interface ModalProps {
  title: string;
  children: ReactNode;
  onClose: () => void;
}

export function Modal({ title, children, onClose }: ModalProps) {
  return (
    <div className="fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/45 sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Закрыть"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />
      <div className="sheet-in surface-strong relative flex max-h-[92dvh] w-full max-w-md flex-col rounded-t-3xl shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button
            type="button"
            aria-label="Закрыть окно"
            onClick={() => {
              hapticLight();
              onClose();
            }}
            className="surface flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
          >
            <X size={19} />
          </button>
        </div>
        <div className="no-scrollbar overflow-y-auto px-5 pb-5">{children}</div>
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  danger,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Modal title={title} onClose={onCancel}>
      <p className="hint-text text-sm leading-relaxed">{message}</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="surface min-h-11 rounded-xl px-4 font-semibold"
        >
          Отмена
        </button>
        <button
          type="button"
          onClick={() => {
            hapticLight();
            onConfirm();
          }}
          className={`min-h-11 rounded-xl px-4 font-semibold text-white ${
            danger ? 'bg-red-600' : 'accent-bg'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

interface SegmentedProps<T extends string> {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  ariaLabel: string;
}

export function Segmented<T extends string>({ value, options, onChange, ariaLabel }: SegmentedProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="surface grid auto-cols-fr grid-flow-col gap-1 rounded-xl p-1"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => {
              hapticLight();
              onChange(option.value);
            }}
            className={`min-h-10 rounded-lg px-2 text-sm font-semibold transition ${
              active ? 'accent-bg shadow' : ''
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="surface-strong rounded-3xl px-5 py-8 text-center">
      <p className="font-bold">{title}</p>
      <p className="hint-text mx-auto mt-1 max-w-xs text-sm leading-relaxed">{text}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  className = '',
  type = 'button',
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  type?: 'button' | 'submit';
}) {
  return (
    <button
      type={type}
      onClick={() => {
        hapticLight();
        onClick?.();
      }}
      className={`accent-bg inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-semibold ${className}`}
    >
      {children}
    </button>
  );
}
