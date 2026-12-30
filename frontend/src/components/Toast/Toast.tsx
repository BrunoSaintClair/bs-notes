import { useCallback, useEffect, useState } from "react";
import { FiAlertTriangle, FiCheck, FiInfo, FiX, FiXCircle } from "react-icons/fi";

interface ToastProps {
  message: string;
  type?: "error" | "success" | "warning" | "info";
  duration?: number;
  onClose: () => void;
}

const EXIT_MS = 200;

const ICONS = {
  error: <FiXCircle className="text-red-400 dark:text-red-600" />,
  success: <FiCheck className="text-green-400 dark:text-green-700" />,
  warning: <FiAlertTriangle className="text-amber-400 dark:text-amber-700" />,
  info: <FiInfo className="text-sky-400 dark:text-sky-700" />,
};

export default function Toast({ message, type = "error", duration = 5000, onClose }: ToastProps) {
  const [isVisible, setIsVisible] = useState(false);

  const dismiss = useCallback(() => {
    setIsVisible(false);
    setTimeout(onClose, EXIT_MS);
  }, [onClose]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsVisible(true));
    const timer = setTimeout(dismiss, duration);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [duration, dismiss]);

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      data-open={isVisible || undefined}
      className="toast fixed top-20 right-4 left-4 z-50 flex items-center gap-3 rounded-xl bg-gray-900 py-2.5 pr-2 pl-4 text-sm font-medium text-white shadow-lg sm:left-auto sm:max-w-md dark:bg-gray-100 dark:text-gray-900"
    >
      <span aria-hidden="true" className="shrink-0 text-lg">{ICONS[type]}</span>
      <span className="flex-1">{message}</span>
      <button type="button" onClick={dismiss} aria-label="Fechar notificação" className="shrink-0 rounded-lg p-2 opacity-70 transition-opacity hover:opacity-100">
        <FiX aria-hidden="true" />
      </button>
    </div>
  );
}
