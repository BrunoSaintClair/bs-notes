interface SwitchProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export default function Switch({ label, checked, onChange, disabled }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 py-1 text-left text-sm font-semibold"
    >
      {label}
      <span aria-hidden="true" className={`h-[22px] w-[38px] shrink-0 rounded-full p-[3px] transition-colors duration-150 ${checked ? "bg-sky-700" : "bg-gray-400 dark:bg-gray-600"}`}>
        <span className={`block size-4 rounded-full bg-white transition-transform duration-[180ms] ease-out ${checked ? "translate-x-4" : ""}`} />
      </span>
    </button>
  );
}
