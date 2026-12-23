import { useEffect, useRef, useState } from "react";
import type { DictionaryItem } from "@/types";

const TOOLTIP_WIDTH = 320;
const TOOLTIP_ID = "dict-tooltip";

interface ActiveTerm {
  item: DictionaryItem;
  top: number;
  left: number;
}

/** Texto do artigo; mostra a definição dos termos do dicionário por mouse, teclado ou toque. */
export default function ArticleContent({ html, items }: { html: string; items: DictionaryItem[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<ActiveTerm | null>(null);

  const open = (target: EventTarget) => {
    const el = (target as HTMLElement).closest<HTMLElement>(".dict-term");
    const item = el && items.find((i) => i.id === el.dataset.termId);
    if (!el || !item || !containerRef.current) return;

    const box = containerRef.current.getBoundingClientRect();
    // getClientRects: um termo quebrado em duas linhas usa a primeira
    const rect = el.getClientRects()[0];
    const maxLeft = Math.max(0, box.width - Math.min(TOOLTIP_WIDTH, box.width));
    el.setAttribute("aria-describedby", TOOLTIP_ID);
    setActive({ item, top: rect.bottom - box.top + 8, left: Math.min(Math.max(0, rect.left - box.left), maxLeft) });
  };

  const close = () => setActive(null);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => e.key === "Escape" && setActive(null);
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [active]);

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseOver={(e) => open(e.target)}
      onMouseOut={close}
      onFocus={(e) => open(e.target)}
      onBlur={close}
      onClick={(e) => open(e.target)}
    >
      <div
        className="post-content max-w-none text-gray-700 dark:text-gray-300"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {active && (
        <div
          id={TOOLTIP_ID}
          role="tooltip"
          style={{ top: active.top, left: active.left, maxWidth: TOOLTIP_WIDTH }}
          className="absolute z-40 w-full pointer-events-none rounded-lg p-4 text-sm leading-relaxed bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 shadow-xl animate-fade-in"
        >
          <strong className="block mb-1 text-gray-900 dark:text-white font-heading">{active.item.term}</strong>
          {active.item.definition}
        </div>
      )}
    </div>
  );
}
