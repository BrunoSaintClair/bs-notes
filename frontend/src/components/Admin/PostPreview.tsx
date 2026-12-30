import { useEffect, useRef } from "react";
import type { DictionaryItem, Tag } from "@/types";
import Article from "@/components/Blog/Article";
import type { PostFormData } from "@/components/Admin/usePostDraft";

interface PostPreviewProps {
  form: PostFormData;
  tags: Tag[];
  dictionaryItems: DictionaryItem[];
  onClose: () => void;
}

export default function PostPreview({ form, tags, dictionaryItems, onClose }: PostPreviewProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label="Prévia do artigo"
      className="dialog m-auto h-[92vh] max-h-none w-[95%] max-w-[960px] rounded-2xl bg-page text-ink"
    >
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-bar px-4 py-2.5 sm:px-6">
        <span className="text-sm font-semibold">Prévia: nada foi publicado ainda</span>
        <button type="button" onClick={() => ref.current?.close()} className="btn">
          Fechar
        </button>
      </div>
      <article className="mx-auto max-w-[728px] px-4 py-8 sm:px-6">
        <Article
          title={form.title || "Sem título"}
          description={form.description}
          content={form.content}
          image={form.image}
          date={form.date}
          tags={tags.filter((t) => form.tagIds.includes(t.id))}
          dictionaryItems={dictionaryItems}
        />
      </article>
    </dialog>
  );
}
