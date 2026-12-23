import type { Post } from "@/types";
import { readCache, writeCache } from "@/utils/storage";

const KEY = "bs_articles_v1";
const MAX_ARTICLES = 15;

/** Últimos artigos lidos, para reabrirem na hora enquanto a versão atual é buscada. */
export const articleCache = {
  get: (ref: string) => readCache<Post[]>(KEY, []).find((p) => p.slug === ref || p.id === ref) ?? null,
  put: (post: Post) => {
    const others = readCache<Post[]>(KEY, []).filter((p) => p.id !== post.id);
    writeCache(KEY, [post, ...others].slice(0, MAX_ARTICLES));
  },
  remove: (ref: string) => {
    writeCache(KEY, readCache<Post[]>(KEY, []).filter((p) => p.slug !== ref && p.id !== ref));
  },
};
