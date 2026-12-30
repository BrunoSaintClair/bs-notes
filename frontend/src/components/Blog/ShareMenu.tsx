import { useEffect, useRef, useState } from "react";
import { FaWhatsapp } from "react-icons/fa";
import { FiCheck, FiLink, FiShare2 } from "react-icons/fi";

interface ShareMenuProps {
  slug: string;
  postTitle: string;
  /** Lado do botão em que o menu se alinha em telas largas. */
  align?: "start" | "end";
}

const ITEM = "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors duration-150 hover:bg-accent-soft";

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Sem HTTPS ou permissão, a API moderna não está disponível
    const textarea = document.createElement("textarea");
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
  }
}

export default function ShareMenu({ slug, postTitle, align = "start" }: ShareMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef(0);
  const shareUrl = `${window.location.origin}/post/${slug}`;

  useEffect(() => () => clearTimeout(timerRef.current), []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setIsOpen(false);
      buttonRef.current?.focus();
    };
    const onLeave = (e: Event) => {
      if (!rootRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onLeave);
    document.addEventListener("focusin", onLeave);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onLeave);
      document.removeEventListener("focusin", onLeave);
    };
  }, [isOpen]);

  const handleCopy = async () => {
    await copyText(shareUrl);
    setCopied(true);
    clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div ref={rootRef} className="relative">
      <button ref={buttonRef} type="button" aria-expanded={isOpen} onClick={() => setIsOpen((open) => !open)} className="btn">
        <FiShare2 aria-hidden="true" className="size-4" />
        Compartilhar
      </button>

      <div
        data-open={isOpen || undefined}
        className={`popover-menu absolute top-full left-0 z-30 mt-1.5 w-48 origin-top-left rounded-xl border border-line bg-popover p-1.5 shadow-xl ${
          align === "end" ? "sm:right-0 sm:left-auto sm:origin-top-right" : ""
        }`}
      >
        <button type="button" onClick={handleCopy} className={ITEM}>
          {copied ? <FiCheck aria-hidden="true" className="size-4 text-accent" /> : <FiLink aria-hidden="true" className="size-4 text-muted" />}
          <span aria-live="polite">{copied ? "Link copiado" : "Copiar link"}</span>
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`${postTitle} — ${shareUrl}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setIsOpen(false)}
          className={ITEM}
        >
          <FaWhatsapp aria-hidden="true" className="size-4 text-muted" />
          WhatsApp
        </a>
      </div>
    </div>
  );
}
