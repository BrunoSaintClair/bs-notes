import { Link } from "react-router-dom";
import { FiEdit2, FiExternalLink, FiTrash2 } from "react-icons/fi";
import type { PostSummary } from "@/types";
import Cover from "@/components/common/Cover";
import PostMeta from "@/components/Blog/PostMeta";

interface PostListProps {
  posts: PostSummary[];
  /** Post aberto no formulário, destacado na lista. */
  editingId: string | null;
  isLoading: boolean;
  onEdit: (post: PostSummary) => void;
  onDelete: (post: PostSummary) => void;
}

export default function PostList({ posts, editingId, isLoading, onEdit, onDelete }: PostListProps) {
  return (
    <section aria-labelledby="post-list-title" className="panel">
      <h2 id="post-list-title" className="mb-2 text-lg font-bold tracking-tight">Artigos ({posts.length})</h2>

      {posts.length === 0 ? (
        <p className="py-10 text-center text-muted">{isLoading ? "Carregando posts..." : "Nenhum post ainda."}</p>
      ) : (
        <ul className="-mr-2 max-h-[46rem] overflow-y-auto pr-2 [scrollbar-width:thin]">
          {posts.map((post) => (
            <li key={post.id} className="flex items-center gap-3 border-t border-line py-3 first:border-t-0">
              <div className="h-11 w-16 shrink-0 overflow-hidden rounded-lg max-sm:hidden">
                <Cover post={post} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className={`mb-0.5 font-sans text-[0.9375rem] leading-snug font-semibold wrap-break-word ${post.id === editingId ? "text-accent" : ""}`}>
                  {post.title}
                </h3>
                <PostMeta post={{ tags: post.tags, date: post.date }} />
                {!post.is_public && <p className="text-[0.8125rem] font-semibold text-danger">Privado</p>}
              </div>
              <div className="flex shrink-0">
                <Link to={`/post/${post.slug}`} className="icon-btn size-8" title="Abrir post" aria-label={`Abrir ${post.title}`}>
                  <FiExternalLink aria-hidden="true" />
                </Link>
                <button type="button" onClick={() => onEdit(post)} className="icon-btn size-8" title="Editar post" aria-label={`Editar ${post.title}`}>
                  <FiEdit2 aria-hidden="true" />
                </button>
                <button type="button" onClick={() => onDelete(post)} className="icon-btn size-8 hover:text-danger" title="Excluir post" aria-label={`Excluir ${post.title}`}>
                  <FiTrash2 aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
