import { Link } from "react-router-dom";
import { FiEdit2, FiExternalLink, FiTrash2 } from "react-icons/fi";
import type { PostSummary } from "@/types";
import Cover from "@/components/common/Cover";
import PostMeta from "@/components/Blog/PostMeta";

interface PostListProps {
  posts: PostSummary[];
  isLoading: boolean;
  onEdit: (post: PostSummary) => void;
  onDelete: (post: PostSummary) => void;
}

export default function PostList({ posts, isLoading, onEdit, onDelete }: PostListProps) {
  if (posts.length === 0) {
    return <p className="py-12 text-center text-muted">{isLoading ? "Carregando posts..." : "Nenhum post ainda."}</p>;
  }

  return (
    <ul aria-label="Artigos">
      {posts.map((post) => (
        <li key={post.id} className="flex items-center gap-3 border-t border-line py-3 sm:gap-4">
          <div className="h-12 w-[4.5rem] shrink-0 overflow-hidden rounded-lg max-sm:hidden">
            <Cover post={post} />
          </div>
          <div className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-4">
            <div className="min-w-0">
              <h2 className="mb-0.5 font-sans text-[0.9375rem] leading-snug font-semibold wrap-break-word">{post.title}</h2>
              <PostMeta post={{ tags: post.tags, date: post.date }} />
            </div>
            {!post.is_public && <p className="text-[0.8125rem] font-semibold text-danger">Privado</p>}
          </div>
          <div className="flex shrink-0">
            <Link to={`/post/${post.slug}`} className="icon-btn" title="Abrir post" aria-label={`Abrir ${post.title}`}>
              <FiExternalLink aria-hidden="true" />
            </Link>
            <button type="button" onClick={() => onEdit(post)} className="icon-btn" title="Editar post" aria-label={`Editar ${post.title}`}>
              <FiEdit2 aria-hidden="true" />
            </button>
            <button type="button" onClick={() => onDelete(post)} className="icon-btn hover:text-danger" title="Excluir post" aria-label={`Excluir ${post.title}`}>
              <FiTrash2 aria-hidden="true" />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
