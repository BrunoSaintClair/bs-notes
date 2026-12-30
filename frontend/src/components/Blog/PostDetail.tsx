import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import type { DictionaryItem, Post, PostSummary } from "@/types";
import { api, AuthExpiredError, NotFoundError, PermissionDeniedError } from "@/services/api";
import Article from "@/components/Blog/Article";
import ShareMenu from "@/components/Blog/ShareMenu";
import PostMeta from "@/components/Blog/PostMeta";
import Cover from "@/components/common/Cover";
import Spinner from "@/components/common/Spinner";
import NotFound from "@/components/common/NotFound";
import { articleCache } from "@/utils/articleCache";
import { usePageTitle } from "@/utils/usePageTitle";

interface PostDetailProps {
  posts: PostSummary[];
  dictionaryItems: DictionaryItem[];
  /** Presente quando o admin está logado: permite abrir posts privados. */
  adminToken: string | null;
}

// Componente próprio para que a rolagem não renderize o artigo inteiro de novo
function ReadingProgressBar() {
  const [readingProgress, setReadingProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0) {
        setReadingProgress(Math.min(scrollTop / docHeight, 1));
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return <div className="reading-progress" style={{ transform: `scaleX(${readingProgress})` }} />;
}

function RelatedPosts({ post, posts }: { post: Post; posts: PostSummary[] }) {
  const related = useMemo(() => {
    const tagIds = new Set(post.tags.map((t) => t.id));
    return posts
      .filter((p) => p.id !== post.id)
      .map((p) => ({ post: p, shared: p.tags.filter((t) => tagIds.has(t.id)).length }))
      .filter((r) => r.shared > 0)
      .sort((a, b) => b.shared - a.shared || b.post.date.localeCompare(a.post.date))
      .slice(0, 3)
      .map((r) => r.post);
  }, [post, posts]);

  if (related.length === 0) return null;

  return (
    <section aria-labelledby="related-title" className="mt-10 border-t border-line pt-7">
      <h2 id="related-title" className="mb-4 text-xl font-bold tracking-[-0.02em]">Artigos relacionados</h2>
      <ul className="grid gap-5 sm:grid-cols-3">
        {related.map((p) => (
          <li key={p.id}>
            <Link to={`/post/${p.slug}`} className="press group flex items-start gap-3.5 sm:block">
              <div className="size-16 shrink-0 overflow-hidden rounded-[10px] sm:h-24 sm:w-full">
                <Cover post={p} className="zoom-on-hover transition-transform duration-[260ms] ease-out group-hover:scale-[1.03]" />
              </div>
              <div>
                <h3 className="mb-1 text-[0.9375rem] leading-snug font-bold transition-colors duration-150 group-hover:text-accent sm:mt-2.5">{p.title}</h3>
                <PostMeta post={p} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function BackButton() {
  const navigate = useNavigate();
  const location = useLocation();
  // "default" é a primeira página aberta na aba: não há para onde voltar dentro do blog
  const cameFromBlog = location.key !== "default";

  return (
    <button
      type="button"
      onClick={() => (cameFromBlog ? navigate(-1) : navigate("/"))}
      className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors duration-150 hover:text-ink"
    >
      <FiArrowLeft aria-hidden="true" />
      Voltar
    </button>
  );
}

/** Deve receber key={postRef}: cada artigo começa com estado próprio. */
function PostPage({ postRef, posts, dictionaryItems, adminToken }: PostDetailProps & { postRef: string }) {
  const [post, setPost] = useState<Post | null>(() => articleCache.get(postRef));
  const [error, setError] = useState<"not-found" | "failed" | null>(null);

  usePageTitle(post?.title);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const fresh = await api.getPost(postRef, adminToken).catch((err) => {
          // Sessão vencida não impede a leitura do que é público
          if (err instanceof AuthExpiredError || err instanceof PermissionDeniedError) return api.getPost(postRef);
          throw err;
        });
        if (cancelled) return;
        setPost(fresh);
        setError(null);
        if (fresh.is_public) articleCache.put(fresh);
        else articleCache.remove(postRef);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof NotFoundError) {
          articleCache.remove(postRef);
          setError("not-found");
        } else {
          console.error(err);
          setError("failed");
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [postRef, adminToken]);

  const isLoaded = post !== null;
  useEffect(() => {
    if (isLoaded && window.location.hash) {
      document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView();
    }
  }, [isLoaded]);

  if (error === "not-found") {
    return <NotFound title="Artigo não encontrado" message="Ele pode ter sido removido ou o endereço está incorreto." />;
  }

  if (!post) {
    return error ? (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="text-danger">Erro ao carregar o artigo.</p>
        <button type="button" onClick={() => window.location.reload()} className="btn">Tentar novamente</button>
      </div>
    ) : (
      <div role="status" className="flex flex-1 items-center justify-center gap-3 p-8 text-sm text-muted">
        <Spinner />
        Carregando artigo...
      </div>
    );
  }

  return (
    <>
      <ReadingProgressBar />

      <main className="page-enter mx-auto w-full max-w-[728px] flex-1 px-4 py-6 sm:px-6 md:py-10">
        <BackButton />

        {!post.is_public && (
          <p className="mb-6 rounded-[10px] bg-amber-100 px-4 py-3 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-200">
            Este post é privado: só você consegue vê-lo.
          </p>
        )}

        <article>
          <Article
            title={post.title}
            description={post.description}
            content={post.content}
            image={post.image}
            date={post.date}
            tags={post.tags}
            readingMinutes={post.reading_minutes}
            dictionaryItems={dictionaryItems}
            actions={post.is_public && <ShareMenu slug={post.slug} postTitle={post.title} align="end" />}
          />
        </article>

        {post.is_public && (
          <div className="mt-10">
            <ShareMenu slug={post.slug} postTitle={post.title} />
          </div>
        )}

        <RelatedPosts post={post} posts={posts} />
      </main>
    </>
  );
}

export default function PostDetail(props: PostDetailProps) {
  const { postRef = "" } = useParams<{ postRef: string }>();
  return <PostPage key={postRef} postRef={postRef} {...props} />;
}
