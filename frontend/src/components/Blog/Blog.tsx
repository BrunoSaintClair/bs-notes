import { useEffect, useMemo, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import type { PostSummary, Tag } from "@/types";
import { api } from "@/services/api";
import PostCard from "@/components/Blog/PostCard";
import HeroSection from "@/components/Blog/HeroSection";
import SearchField from "@/components/common/SearchField";
import SegmentedControl from "@/components/common/SegmentedControl";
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

  const tagOptions = useMemo(
    () => [{ value: null, label: "Todos" }, ...tags.map((tag) => ({ value: tag.name, label: tag.name }))],
    [tags],
  );

  return (
    <main className="page-enter mx-auto w-full max-w-[1168px] flex-1 px-4 py-6 sm:px-6 md:py-10">
      <h1 className="sr-only">Artigos</h1>

      {heroPost && <HeroSection post={heroPost} />}

      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedControl label="Filtrar por tag" options={tagOptions} value={selectedTag} onChange={changeTag} />
        <SearchField label="Procurar artigos" value={searchQuery} onChange={changeQuery} />
      </div>

      {filteredPosts.length === 0 ? (
        <p className="py-20 text-center text-sm text-muted">
          {isFiltering ? "Nenhum artigo encontrado para essa busca." : "Nenhum artigo publicado ainda."}
        </p>
      ) : (
        <>
          <div>
            {displayedPosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
          {hasMorePosts && (
            <div className="flex justify-center pt-8">
              <button type="button" onClick={showMore} className="btn">Ver mais artigos</button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
