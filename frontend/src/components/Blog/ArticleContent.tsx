import { useEffect, useRef, useState } from "react";
import type { DictionaryItem } from "@/types";

const TOOLTIP_WIDTH = 280;
const TOOLTIP_ID = "dict-tooltip";
/** Evita abrir quando o mouse só está de passagem pelo termo. */
const HOVER_DELAY_MS = 120;
/** Ir de um termo a outro dentro deste intervalo troca a definição na hora. */
const WARM_MS = 300;

interface ActiveTerm {
  item: DictionaryItem;
  top: number;
  left: number;
  /** Centro do termo em relação ao balão, de onde ele cresce. */
  originX: number;
  instant: boolean;
}

/** Texto do artigo; mostra a definição dos termos do dicionário por mouse, teclado ou toque. */
export default function ArticleContent({ html, items }: { html: string; items: DictionaryItem[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef(0);
  const closedAtRef = useRef(0);
  // Continua preenchido ao fechar, para o texto não sumir durante a saída
  const [active, setActive] = useState<ActiveTerm | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const open = (target: EventTarget, delay: number) => {
    const el = (target as HTMLElement).closest<HTMLElement>(".dict-term");
    const item = el && items.find((i) => i.id === el.dataset.termId);
    if (!el || !item) return;

    clearTimeout(timerRef.current);
    if (isOpen && active?.item.id === item.id) return;

    const instant = isOpen || performance.now() - closedAtRef.current < WARM_MS;
    const show = () => {
      const container = containerRef.current;
      if (!container) return;
      const box = container.getBoundingClientRect();
      // getClientRects: um termo quebrado em duas linhas usa a primeira
      const rect = el.getClientRects()[0];
      const termLeft = rect.left - box.left;
      const maxLeft = Math.max(0, box.width - TOOLTIP_WIDTH);
      const left = Math.min(Math.max(0, termLeft), maxLeft);
      el.setAttribute("aria-describedby", TOOLTIP_ID);
      setActive({ item, top: rect.bottom - box.top + 8, left, originX: termLeft + rect.width / 2 - left, instant });
      setIsOpen(true);
    };

    if (instant || delay === 0) show();
    else timerRef.current = window.setTimeout(show, delay);
  };

  const close = () => {
    clearTimeout(timerRef.current);
    if (!isOpen) return;
    closedAtRef.current = performance.now();
    setActive((current) => current && { ...current, instant: false });
    setIsOpen(false);
  };

  useEffect(() => () => clearTimeout(timerRef.current), []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => e.key === "Escape" && setIsOpen(false);
    // No toque não existe "tirar o mouse": tocar em qualquer outro lugar fecha
    const onPointerDown = (e: PointerEvent) => {
      if (!(e.target as Element).closest(".dict-term")) setIsOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [isOpen]);

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseOver={(e) => open(e.target, HOVER_DELAY_MS)}
      onMouseOut={close}
      onFocus={(e) => open(e.target, 0)}
      onBlur={close}
      onClick={(e) => open(e.target, 0)}
    >
      <div className="post-content" dangerouslySetInnerHTML={{ __html: html }} />
      <div
        id={TOOLTIP_ID}
        role="tooltip"
        data-open={isOpen || undefined}
        data-instant={active?.instant || undefined}
        style={{ top: active?.top, left: active?.left, maxWidth: TOOLTIP_WIDTH, transformOrigin: `${active?.originX ?? 0}px 0` }}
        className="dict-tooltip pointer-events-none absolute z-30 w-full rounded-[10px] border border-line bg-popover px-3.5 py-3 text-sm leading-normal text-prose shadow-lg"
      >
        <strong className="block font-semibold text-ink">{active?.item.term}</strong>
        {active?.item.definition}
      </div>
    </div>
  );
}
