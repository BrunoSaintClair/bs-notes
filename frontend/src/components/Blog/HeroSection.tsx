import { Link } from "react-router-dom";
import type { PostSummary } from "@/types";
import Cover from "@/components/common/Cover";
import PostMeta from "@/components/Blog/PostMeta";

/** Artigo mais recente, em destaque no topo da home. */
export default function HeroSection({ post }: { post: PostSummary }) {
  return (
    <Link to={`/post/${post.slug}`} className="press group relative mb-10 block h-[340px] overflow-hidden rounded-2xl bg-gray-950 md:h-[380px]">
      {/* Sem imagem, o degradê sobre o fundo escuro já basta */}
      {post.image && <Cover post={post} lazy={false} className="zoom-on-hover transition-transform duration-[260ms] ease-out group-hover:scale-[1.03]" />}
      <div className="absolute inset-0 bg-linear-to-t from-gray-950/95 from-10% via-gray-950/65 via-40% to-transparent to-80%" />

      <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-8">
        <h2 className="mb-2.5 max-w-3xl text-2xl leading-[1.12] font-extrabold tracking-[-0.03em] sm:text-[2rem] md:text-4xl">{post.title}</h2>
        <p className="mb-3 line-clamp-3 max-w-2xl text-[0.9375rem] leading-relaxed text-gray-200 sm:line-clamp-2 sm:text-base">{post.description}</p>
        <PostMeta post={post} className="text-gray-300" />
      </div>
    </Link>
  );
}
