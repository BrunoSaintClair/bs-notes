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
      className="m-auto w-[95%] max-w-[960px] h-[92vh] max-h-none rounded-xl bg-surface dark:bg-gray-950 text-on-surface dark:text-gray-100 border border-gray-200 dark:border-gray-800 shadow-2xl backdrop:bg-black/60"
    >
      <div className="sticky top-0 z-50 flex items-center justify-between px-6 py-3 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <span className="text-sm font-semibold">Prévia: nada foi publicado ainda</span>
        <button type="button" onClick={() => ref.current?.close()} className="text-sm font-semibold text-sky-blue cursor-pointer">
          Fechar
        </button>
      </div>
      <article className="max-w-[860px] mx-auto px-4 sm:px-6 py-10">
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
