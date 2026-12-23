import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import type { DictionaryItem, Post, PostSummary } from "@/types";
import { api, AuthExpiredError, NotFoundError, PermissionDeniedError } from "@/services/api";
import Article from "@/components/Blog/Article";
import ShareMenu from "@/components/Blog/ShareMenu";
import NotFound from "@/components/common/NotFound";
import { articleCache } from "@/utils/articleCache";
import { formatDate } from "@/utils/date";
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
        setReadingProgress(Math.min((scrollTop / docHeight) * 100, 100));
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return <div className="reading-progress" style={{ width: `${readingProgress}%` }} />;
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
    <section aria-labelledby="related-title" className="mt-14">
      <h2 id="related-title" className="text-xl font-bold text-gray-900 dark:text-white font-heading mb-5">Leia também</h2>
      <ul className="grid gap-4 sm:grid-cols-3">
        {related.map((p) => (
          <li key={p.id}>
            <Link
              to={`/post/${p.slug}`}
              className="block h-full p-4 rounded-xl border border-gray-200 dark:border-gray-800 hover:border-sky-blue dark:hover:border-sky-blue transition-colors"
            >
              <span className="block font-semibold text-gray-900 dark:text-white leading-snug mb-2">{p.title}</span>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {formatDate(p.date)} · {p.reading_minutes} min
              </span>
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
      onClick={() => (cameFromBlog ? navigate(-1) : navigate("/"))}
      className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-10 inline-flex items-center gap-2 text-sm font-medium transition-colors cursor-pointer animate-fade-in"
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
      </svg>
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
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-4">
        <p className="text-red-500 text-sm">Erro ao carregar o artigo.</p>
        <button onClick={() => window.location.reload()} className="text-sky-blue text-sm font-medium cursor-pointer">
          Tentar novamente
        </button>
      </div>
    ) : (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="flex items-center gap-3 text-gray-400 dark:text-gray-500">
          <div className="w-5 h-5 border-2 border-gray-300 dark:border-gray-600 border-t-sky-blue rounded-full animate-spin" />
          <span className="text-sm font-medium">Carregando artigo...</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <ReadingProgressBar />

      <main className="flex-1 w-full max-w-[720px] lg:max-w-[860px] mx-auto px-4 sm:px-6 py-10 md:py-16 shrink-0">
        <BackButton />

        {!post.is_public && (
          <p className="mb-8 px-4 py-3 rounded-lg text-sm bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">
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
            actions={post.is_public && <ShareMenu slug={post.slug} postTitle={post.title} />}
          />
        </article>

        {post.is_public && (
          <div className="mt-12 pt-8 border-t border-gray-200 dark:border-gray-800">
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
