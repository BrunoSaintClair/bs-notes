import type { PostSummary } from "@/types";
import { formatDate } from "@/utils/date";

interface PostMetaProps {
  post: Pick<PostSummary, "tags" | "date"> & { reading_minutes?: number };
  className?: string;
  /** Escreve "min de leitura"; nas listas, só "min". */
  verbose?: boolean;
}

/** Linha discreta com tags, data e tempo de leitura. */
export default function PostMeta({ post, className = "text-muted", verbose = false }: PostMetaProps) {
  const parts = [...post.tags.map((tag) => tag.name), formatDate(post.date)];
  if (post.reading_minutes) parts.push(`${post.reading_minutes} min${verbose ? " de leitura" : ""}`);
  return <p className={`text-[0.8125rem] ${className}`}>{parts.join(", ")}</p>;
}
