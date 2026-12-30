import { FiSearch } from "react-icons/fi";

interface SearchFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export default function SearchField({ label, value, onChange }: SearchFieldProps) {
  return (
    <div className="relative w-full sm:w-56">
      <FiSearch aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="field h-10 py-0 pl-9 text-sm"
      />
    </div>
  );
}
