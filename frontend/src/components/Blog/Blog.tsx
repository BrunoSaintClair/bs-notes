import { useEffect, useMemo, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import type { PostSummary, Tag } from "@/types";
import { api } from "@/services/api";
import PostCard from "@/components/Blog/PostCard";
import HeroSection from "@/components/Blog/HeroSection";
import { normalize } from "@/utils/text";
import { usePageTitle } from "@/utils/usePageTitle";

const PAGE_SIZE = 5;

interface BlogProps {
  posts: PostSummary[];
  tags: Tag[];
}

/** Ids dos posts cujo texto contém a busca (a listagem não traz o texto dos artigos). */
function useContentSearch(query: string): Set<string> {
  const [result, setResult] = useState<{ query: string; ids: Set<string> }>({ query: "", ids: new Set() });

  useEffect(() => {
    if (query.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      api.searchPosts(query, controller.signal)
        .then((ids) => setResult({ query, ids: new Set(ids) }))
        // Sem o servidor, a busca segue por título e descrição
        .catch((err) => !controller.signal.aborted && console.error(err));
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return useMemo(() => (result.query === query ? result.ids : new Set()), [result, query]);
}

export default function Blog({ posts, tags }: BlogProps) {
  usePageTitle();
  const location = useLocation();

  // Os filtros ficam também na URL, para sobreviverem ao "voltar" e poderem ser compartilhados
  const [params, setParams] = useSearchParams();
  const [selectedTag, setSelectedTag] = useState<string | null>(params.get("tag"));
  const [searchQuery, setSearchQuery] = useState<string>(params.get("busca") ?? "");
  const [postsToShow, setPostsToShow] = useState<number>(Math.max(PAGE_SIZE, Number(params.get("mostrar")) || 0));

  const syncUrl = (tag: string | null, query: string, shown: number) => {
    const next = new URLSearchParams();
    if (tag) next.set("tag", tag);
    if (query.trim()) next.set("busca", query.trim());
    if (shown > PAGE_SIZE) next.set("mostrar", String(shown));
    setParams(next, { replace: true, state: location.state });
  };

  const changeTag = (tag: string | null) => {
    setSelectedTag(tag);
    setPostsToShow(PAGE_SIZE);
    syncUrl(tag, searchQuery, PAGE_SIZE);
  };

  const changeQuery = (query: string) => {
    setSearchQuery(query);
    setPostsToShow(PAGE_SIZE);
    syncUrl(selectedTag, query, PAGE_SIZE);
  };

  const showMore = () => {
    setPostsToShow(postsToShow + PAGE_SIZE);
    syncUrl(selectedTag, searchQuery, postsToShow + PAGE_SIZE);
  };

  const query = normalize(searchQuery.trim());
  const contentMatches = useContentSearch(query);

  const filteredPosts = useMemo(() => {
    const words = query.split(/\s+/).filter(Boolean);
    return posts
      .filter((post) => !selectedTag || post.tags.some((tag) => tag.name === selectedTag))
      .filter((post) => {
        const text = normalize(`${post.title} ${post.description}`);
        return words.every((word) => text.includes(word)) || contentMatches.has(post.id);
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [posts, selectedTag, query, contentMatches]);

  // Com filtro ativo, todos os resultados aparecem na lista, logo abaixo da busca
  const isFiltering = selectedTag !== null || query !== "";
  const heroPost = !isFiltering && filteredPosts.length > 0 ? filteredPosts[0] : null;
  const regularPosts = heroPost ? filteredPosts.slice(1) : filteredPosts;
  const displayedPosts = regularPosts.slice(0, postsToShow);
  const hasMorePosts = regularPosts.length > postsToShow;

  return (
    <main className="flex-1 max-w-[1120px] mx-auto px-4 sm:px-6 py-10 md:py-16 w-full animate-fade-in">
      {/* Hero Section */}

      {heroPost && (
        <HeroSection post={heroPost} />
      )}

      {/* Filter bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-10 pb-6 border-b border-gray-200/80 dark:border-gray-800/60 animate-fade-in-up-delay-1">
        {/* Tag filters */}
        <div className="flex gap-1 overflow-x-auto custom-scrollbar pb-1">
          <button
            onClick={() => changeTag(null)}
            aria-pressed={selectedTag === null}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-200 cursor-pointer ${
              selectedTag === null
                ? "text-sky-blue bg-sky-blue/8 dark:bg-sky-blue/10"
                : "text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/50"
            }`}
          >
            Todos
          </button>
          {tags.map((tag) => (
            <button
              key={tag.id}
              onClick={() => changeTag(tag.name)}
              aria-pressed={selectedTag === tag.name}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-200 cursor-pointer ${
                selectedTag === tag.name
                  ? "text-sky-blue bg-sky-blue/8 dark:bg-sky-blue/10"
                  : "text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/50"
              }`}
            >
              {tag.name}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="flex items-center gap-3 min-w-fit px-4 py-2.5 rounded-lg border border-transparent transition-all duration-200 focus-within:border-gray-200 dark:focus-within:border-gray-700 focus-within:bg-white dark:focus-within:bg-gray-800/50">
          <svg
            className="w-4 h-4 text-gray-400 dark:text-gray-500 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8"></circle>
            <path d="m21 21-4.35-4.35"></path>
          </svg>
          <input
            type="search"
            aria-label="Procurar artigos"
            placeholder="Procurar artigos..."
            value={searchQuery}
            onChange={(e) => changeQuery(e.target.value)}
            className="bg-transparent text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:outline-none text-sm w-40 transition-colors duration-200"
          />
        </div>
      </div>

      {/* Articles list */}
      <div className="animate-fade-in-up-delay-2">
        {filteredPosts.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-400 dark:text-gray-500 text-sm">{isFiltering ? "Nenhum artigo encontrado para essa busca." : "Nenhum artigo publicado ainda."}</p>
          </div>
        ) : displayedPosts.length > 0 ? (
          <>
            {displayedPosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
            {hasMorePosts && (
              <div className="flex justify-center pt-10">
                <button
                  onClick={showMore}
                  className="group flex items-center justify-center gap-2 px-6 py-3 text-sm text-gray-500 dark:text-gray-400 font-medium rounded-xl hover:text-sky-blue dark:hover:text-sky-blue hover:border-sky-blue/30 dark:hover:border-sky-blue/20 transition-all duration-300 cursor-pointer"
                >
                  Ver mais artigos
                  <svg
                    className="w-4 h-4 transition-transform duration-200 group-hover:translate-y-0.5"
                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                  </svg>
                </button>
              </div>
            )}
          </>
        ) : null}
      </div>
    </main>
  );
}
