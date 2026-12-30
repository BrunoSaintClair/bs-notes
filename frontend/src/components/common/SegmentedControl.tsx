import { useLayoutEffect, useRef } from "react";

interface Option<T> {
  value: T;
  label: string;
  /** Número ao lado do nome; some quando é zero. */
  badge?: { count: number; label: string };
}

interface SegmentedControlProps<T> {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}

const ITEM = "shrink-0 px-3 sm:px-3.5 py-2 text-sm font-medium whitespace-nowrap";

function OptionLabel({ label, badge }: Pick<Option<unknown>, "label" | "badge">) {
  return (
    <>
      {label}
      {badge && badge.count > 0 && (
        <span className="relative ml-1.5 rounded-full bg-sky-700 px-1.5 py-0.5 text-xs font-bold text-white tabular-nums">
          {badge.count}<span className="sr-only"> {badge.label}</span>
        </span>
      )}
    </>
  );
}

/** Grupo de opções com um destaque que desliza até a escolhida.
 *  O destaque é uma cópia da lista recortada (clip-path), para a cor do texto mudar junto. */
export default function SegmentedControl<T extends string | number | boolean | null>({ label, options, value, onChange }: SegmentedControlProps<T>) {
  const groupRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const group = groupRef.current;
    const active = activeRef.current;
    if (!group || !active) return;

    const clip = () => {
      const button = group.querySelector<HTMLElement>("[aria-pressed=true]");
      if (!button) {
        active.style.clipPath = "inset(0 100% 0 0)";
        return;
      }
      const right = active.offsetWidth - button.offsetLeft - button.offsetWidth;
      const bottom = active.offsetHeight - button.offsetTop - button.offsetHeight;
      active.style.clipPath = `inset(${button.offsetTop}px ${right}px ${bottom}px ${button.offsetLeft}px round 8px)`;
    };

    clip();
    // As larguras mudam quando a fonte termina de carregar
    const observer = new ResizeObserver(clip);
    observer.observe(group);
    group.querySelectorAll("button").forEach((button) => observer.observe(button));
    return () => observer.disconnect();
  }, [options, value]);

  return (
    <div className="max-w-full">
      <div ref={groupRef} role="group" aria-label={label} className="relative inline-flex max-w-full flex-wrap">
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className={`${ITEM} text-muted transition-colors duration-150 hover:text-ink`}
          >
            <OptionLabel label={option.label} badge={option.badge} />
          </button>
        ))}
        <div ref={activeRef} aria-hidden="true" className="segmented-active pointer-events-none absolute inset-0 flex flex-wrap bg-accent-soft text-accent">
          {options.map((option) => (
            <span key={String(option.value)} className={ITEM}><OptionLabel label={option.label} badge={option.badge} /></span>
          ))}
        </div>
      </div>
    </div>
  );
}
