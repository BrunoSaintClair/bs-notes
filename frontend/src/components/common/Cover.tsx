import { useState } from "react";
import type { PostSummary } from "@/types";

interface CoverProps {
  post: Pick<PostSummary, "image" | "title" | "tags">;
  className?: string;
  /** Imagens fora da primeira tela só carregam quando chegam perto dela. */
  lazy?: boolean;
}

/** Capa do post. Sem imagem, ou se ela falhar, mostra a inicial da primeira tag. */
export default function Cover({ post, className = "", lazy = true }: CoverProps) {
  const [failedImage, setFailedImage] = useState<string | null>(null);

  if (post.image && post.image !== failedImage) {
    return (
      <img
        src={post.image}
        alt=""
        loading={lazy ? "lazy" : undefined}
        onError={() => setFailedImage(post.image ?? null)}
        className={`size-full object-cover ${className}`}
      />
    );
  }

  const initial = (post.tags[0]?.name ?? post.title).trim().charAt(0).toUpperCase();
  return (
    <div aria-hidden="true" className={`[container-type:size] grid size-full place-items-center bg-accent-soft ${className}`}>
      <span className="font-heading text-[45cqh] leading-none font-extrabold text-sky-blue">{initial}</span>
    </div>
  );
}
