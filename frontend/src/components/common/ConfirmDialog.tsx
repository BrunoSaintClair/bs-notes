import { useEffect, useRef } from "react";

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

export default function ConfirmDialog({ title, message, confirmLabel, onConfirm, onClose }: ConfirmOptions & { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="confirm-title"
      className="dialog m-auto w-[calc(100%-2rem)] max-w-[420px] rounded-2xl bg-page p-6 text-ink"
    >
      <h2 id="confirm-title" className="text-lg font-bold tracking-tight">{title}</h2>
      <p className="mt-2 mb-6 text-[0.9375rem] leading-relaxed text-muted">{message}</p>
      <div className="flex justify-end gap-2.5">
        {/* Primeiro no foco: um Enter por engano cancela em vez de confirmar */}
        <button type="button" onClick={() => ref.current?.close()} className="btn">
          Cancelar
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            ref.current?.close();
          }}
          className="btn btn-danger"
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
