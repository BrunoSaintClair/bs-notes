import { Link } from "react-router-dom";
import type { PostSummary } from "@/types";
import Cover from "@/components/common/Cover";
import PostMeta from "@/components/Blog/PostMeta";

export default function PostCard({ post }: { post: PostSummary }) {
  return (
    <article className="press group relative flex items-start gap-3.5 border-t border-line py-4.5 first:border-t-0 sm:items-center sm:gap-6">
      <div className="size-24 shrink-0 overflow-hidden rounded-xl sm:h-[118px] sm:w-44">
        <Cover post={post} className="zoom-on-hover transition-transform duration-[260ms] ease-out group-hover:scale-[1.03]" />
      </div>

      <div className="min-w-0">
        <h3 className="text-[1.0625rem] leading-snug font-bold tracking-[-0.02em] sm:text-xl">
          {/* after:inset-0 estende o link ao card inteiro */}
          <Link to={`/post/${post.slug}`} className="transition-colors duration-150 group-hover:text-accent after:absolute after:inset-0">
            {post.title}
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[0.9375rem] leading-normal text-muted max-sm:hidden">{post.description}</p>
        <PostMeta post={post} className="mt-2 text-muted" />
      </div>
    </article>
  );
}
