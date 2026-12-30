import { useMemo, useState } from "react";
import type { DictionaryItem, Tag } from "@/types";
import ArticleContent from "@/components/Blog/ArticleContent";
import { prepareArticle, type Heading } from "@/utils/articleHtml";
import PostMeta from "@/components/Blog/PostMeta";
import { scrollBehavior } from "@/utils/motion";

interface ArticleProps {
  title: string;
  description: string;
  content: string;
  image?: string;
  date: string;
  tags: Tag[];
  readingMinutes?: number;
  dictionaryItems: DictionaryItem[];
  /** Botões exibidos ao lado da data. */
  actions?: React.ReactNode;
}

function TableOfContents({ headings }: { headings: Heading[] }) {
  const topLevel = Math.min(...headings.map((h) => h.level));

  const goTo = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: scrollBehavior() });
    window.history.replaceState(window.history.state, "", `#${id}`);
  };

  return (
    <nav aria-label="Sumário" className="mb-8 border-y border-line py-3.5 text-[0.9375rem]">
      {/* Sumários longos começam fechados para não empurrar o texto para baixo */}
      <details open={headings.length <= 10}>
        <summary className="cursor-pointer font-semibold">Neste artigo</summary>
        <ul className="mt-1">
          {headings.map((h) => (
            <li key={h.id} style={{ paddingLeft: `${h.level - topLevel}rem` }}>
              <a href={`#${h.id}`} onClick={(e) => goTo(e, h.id)} className="block py-1 text-muted transition-colors duration-150 hover:text-accent">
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
      <header className="mb-7">
        <h1 className="page-title wrap-break-word">{title}</h1>
        <p className="mt-3.5 text-lg leading-normal text-muted">{description}</p>
        <div className="mt-5 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <PostMeta post={{ tags, date, reading_minutes: readingMinutes }} verbose />
          {actions}
        </div>
      </header>

      {image && image !== failedImage && (
        <img
          src={image}
          alt=""
          className="mb-8 max-h-[420px] w-full rounded-[14px] object-cover"
          onError={() => setFailedImage(image)}
        />
      )}

      {headings.length >= 3 && <TableOfContents headings={headings} />}

      <ArticleContent html={html} items={dictionaryItems} />
    </>
  );
}
