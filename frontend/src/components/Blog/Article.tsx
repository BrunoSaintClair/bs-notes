import { useMemo, useState } from "react";
import type { DictionaryItem, Tag } from "@/types";
import ArticleContent from "@/components/Blog/ArticleContent";
import { prepareArticle, type Heading } from "@/utils/articleHtml";
import { formatDate } from "@/utils/date";

interface ArticleProps {
  title: string;
  description: string;
  content: string;
  image?: string;
  date: string;
  tags: Tag[];
  readingMinutes?: number;
  dictionaryItems: DictionaryItem[];
  /** Botões exibidos logo abaixo da data. */
  actions?: React.ReactNode;
}

function TableOfContents({ headings }: { headings: Heading[] }) {
  const topLevel = Math.min(...headings.map((h) => h.level));

  const goTo = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    window.history.replaceState(window.history.state, "", `#${id}`);
  };

  return (
    <nav aria-label="Sumário" className="mb-12 rounded-xl border border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-gray-900/40 p-5">
      {/* Sumários longos começam fechados para não empurrar o texto para baixo */}
      <details open={headings.length <= 10}>
        <summary className="text-sm font-bold text-gray-900 dark:text-white font-heading cursor-pointer">Neste artigo</summary>
        <ul className="mt-3 space-y-2">
          {headings.map((h) => (
            <li key={h.id} style={{ paddingLeft: `${(h.level - topLevel) * 1}rem` }}>
              <a href={`#${h.id}`} onClick={(e) => goTo(e, h.id)} className="text-sm text-gray-500 dark:text-gray-400 hover:text-sky-blue dark:hover:text-sky-blue transition-colors">
                {h.text}
              </a>
            </li>
          ))}
        </ul>
      </details>
    </nav>
  );
}

/** Corpo de um artigo, igual na página pública e na prévia do admin. */
export default function Article({
  title, description, content, image, date, tags, readingMinutes, dictionaryItems, actions,
}: ArticleProps) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const { html, headings } = useMemo(() => prepareArticle(content, dictionaryItems), [content, dictionaryItems]);

  return (
    <>
      <header className="mb-12 animate-fade-in-up">
        <div className="flex flex-wrap items-center gap-3 mb-5">
          {tags.map((tag) => (
            <span
              key={tag.id}
              className="text-[11px] font-semibold uppercase text-sky-blue tracking-widest bg-sky-blue/8 dark:bg-sky-blue/15 px-3 py-1.5 rounded-full"
            >
              {tag.name}
            </span>
          ))}
        </div>

        <h1 className="text-3xl sm:text-4xl md:text-[2.75rem] font-extrabold text-gray-900 dark:text-white mb-5 leading-[1.1] tracking-tight font-heading wrap-break-word">
          {title}
        </h1>

        <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400 font-medium mb-8">
          <span>{formatDate(date)}</span>
          {readingMinutes && (
            <>
              <span aria-hidden="true">·</span>
              <span>{readingMinutes} min de leitura</span>
            </>
          )}
        </div>

        {actions && <div className="mb-8">{actions}</div>}

        <p className="text-base md:text-lg text-gray-500 dark:text-gray-400 leading-relaxed max-w-2xl border-l-4 border-sky-blue pl-5 py-1">
          {description}
        </p>
      </header>

      {image && image !== failedImage && (
        <div className="w-full mb-14 rounded-xl overflow-hidden animate-fade-in-up-delay-1">
          <img
            src={image}
            alt=""
            className="w-full h-auto max-h-[480px] object-cover rounded-xl"
            onError={() => setFailedImage(image)}
          />
        </div>
      )}

      {headings.length >= 3 && <TableOfContents headings={headings} />}

      <ArticleContent html={html} items={dictionaryItems} />
    </>
  );
}
