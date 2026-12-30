import type { Post, PostSummary, Tag, DictionaryItem, User, PostCreate, TagCreate, DictionaryItemCreate, VisitStats, Feedback, FeedbackPage } from "@/types";

const API_URL = import.meta.env.VITE_API_URL ?? "";

export class AuthExpiredError extends Error {
  constructor(message = "Sessão expirada. Faça login novamente.") {
    super(message);
    this.name = "AuthExpiredError";
  }
}

export class PermissionDeniedError extends Error {
  constructor(message = "Você não tem permissão para acessar esta área.") {
    super(message);
    this.name = "PermissionDeniedError";
  }
}

export class NotFoundError extends Error {
  constructor(message = "Não encontrado.") {
    super(message);
    this.name = "NotFoundError";
  }
}

// O banco guarda imagens como "/images/<id>". Quando a API fica em outro domínio, o
// endereço completo é montado na leitura e desfeito ao salvar.
const toAbsoluteImage = (url?: string) => (url?.startsWith("/images/") ? API_URL + url : url);
const toStoredImage = (url?: string) =>
  API_URL && url?.startsWith(`${API_URL}/images/`) ? url.slice(API_URL.length) : url;

const readSummary = <T extends PostSummary>(post: T): T => ({ ...post, image: toAbsoluteImage(post.image) });
const readPost = (post: Post): Post => ({
  ...readSummary(post),
  content: post.content.replaceAll('src="/images/', `src="${API_URL}/images/`),
});
const writePost = (post: PostCreate): PostCreate => ({
  ...post,
  image: toStoredImage(post.image),
  content: post.content.replaceAll(`src="${API_URL}/images/`, 'src="/images/'),
});

/** Usa a explicação enviada pela API, quando houver. */
const ensureOk = async (response: Response, fallback: string) => {
  if (response.ok) return;
  const body = await response.json().catch(() => null);
  const message = typeof body?.detail === "string" ? body.detail : fallback;
  if (response.status === 404) throw new NotFoundError(message);
  throw new Error(message);
};

const getAuthHeaders = (token: string) => ({
  "Content-Type": "application/json",
  "Authorization": `Bearer ${token}`
});

const checkAuth = (response: Response) => {
  if (response.status === 401) {
    throw new AuthExpiredError();
  }
  if (response.status === 403) {
    throw new PermissionDeniedError();
  }
};

export const api = {
  getPosts: async (): Promise<PostSummary[]> => {
    const response = await fetch(`${API_URL}/posts/`);
    await ensureOk(response, "Erro buscando posts");
    return ((await response.json()) as PostSummary[]).map(readSummary);
  },

  getAdminPosts: async (token: string): Promise<PostSummary[]> => {
    const response = await fetch(`${API_URL}/posts/admin`, {
      headers: getAuthHeaders(token),
    });
    checkAuth(response);
    await ensureOk(response, "Erro buscando todos os posts para admin");
    return ((await response.json()) as PostSummary[]).map(readSummary);
  },

  /** Com token de admin, também abre posts privados. */
  getPost: async (ref: string, token?: string | null): Promise<Post> => {
    const path = token ? `/posts/admin/${encodeURIComponent(ref)}` : `/posts/${encodeURIComponent(ref)}`;
    const response = await fetch(`${API_URL}${path}`, { headers: token ? getAuthHeaders(token) : undefined });
    checkAuth(response);
    await ensureOk(response, "Erro ao carregar o artigo.");
    return readPost(await response.json());
  },

  searchPosts: async (query: string, signal?: AbortSignal): Promise<string[]> => {
    const response = await fetch(`${API_URL}/posts/search?q=${encodeURIComponent(query)}`, { signal });
    await ensureOk(response, "Erro na busca");
    return response.json();
  },

  getTags: async (): Promise<Tag[]> => {
    const response = await fetch(`${API_URL}/tags/?limit=1000`);
    await ensureOk(response, "Erro buscando tags");
    return response.json();
  },

  getDictionaryItems: async (): Promise<DictionaryItem[]> => {
    const response = await fetch(`${API_URL}/dictionary/?limit=1000`);
    await ensureOk(response, "Erro buscando itens do dicionário");
    const data = await response.json();
    return data.items; 
  },

  loginGoogle: async (token: string): Promise<{ user: User; access_token: string }> => {
    const response = await fetch(`${API_URL}/users/auth/google`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ token }),
    });

    await ensureOk(response, "Falha no login com Google");
    return response.json();
  },

  createPost: async (post: PostCreate, token: string): Promise<Post> => {
    const response = await fetch(`${API_URL}/posts/`, {
      method: "POST",
      headers: getAuthHeaders(token),
      body: JSON.stringify(writePost(post)),
    });
    checkAuth(response);
    await ensureOk(response, "Erro ao criar post");
    return readPost(await response.json());
  },

  updatePost: async (id: string, post: PostCreate, token: string): Promise<Post> => {
    const response = await fetch(`${API_URL}/posts/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(token),
      body: JSON.stringify(writePost(post)),
    });
    checkAuth(response);
    await ensureOk(response, "Erro ao atualizar post");
    return readPost(await response.json());
  },

  deletePost: async (id: string, token: string): Promise<void> => {
    const response = await fetch(`${API_URL}/posts/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders(token),
    });
    checkAuth(response);
    await ensureOk(response, "Erro ao deletar post");
  },

  createTag: async (tag: TagCreate, token: string): Promise<Tag> => {
    const response = await fetch(`${API_URL}/tags/`, {
      method: "POST",
      headers: getAuthHeaders(token),
      body: JSON.stringify(tag),
    });
    checkAuth(response);
    await ensureOk(response, "Erro ao criar tag");
    return response.json();
  },

  deleteTag: async (id: string, token: string): Promise<void> => {
    const response = await fetch(`${API_URL}/tags/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders(token),
    });
    checkAuth(response);
    await ensureOk(response, "Erro ao deletar tag");
  },

  createDictionaryItem: async (item: DictionaryItemCreate, token: string): Promise<DictionaryItem> => {
    const response = await fetch(`${API_URL}/dictionary/`, {
      method: "POST",
      headers: getAuthHeaders(token),
      body: JSON.stringify(item),
    });
    checkAuth(response);
    await ensureOk(response, "Erro ao criar item");
    return response.json();
  },

  updateDictionaryItem: async (id: string, item: DictionaryItemCreate, token: string): Promise<DictionaryItem> => {
    const response = await fetch(`${API_URL}/dictionary/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(token),
      body: JSON.stringify(item),
    });
    checkAuth(response);
    await ensureOk(response, "Erro ao atualizar item");
    return response.json();
  },

  deleteDictionaryItem: async (id: string, token: string): Promise<void> => {
    const response = await fetch(`${API_URL}/dictionary/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders(token),
    });
    checkAuth(response);
    await ensureOk(response, "Erro ao deletar item");
  },

  sendFeedback: async (data: { name: string; email: string; message: string }): Promise<void> => {
    const response = await fetch(`${API_URL}/feedback/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    await ensureOk(response, "Erro ao enviar feedback");
  },

  getFeedbacks: async (token: string, page: number, onlyUnread: boolean): Promise<FeedbackPage> => {
    const response = await fetch(`${API_URL}/feedback/?page=${page}&only_unread=${onlyUnread}`, {
      headers: getAuthHeaders(token),
    });
    checkAuth(response);
    await ensureOk(response, "Erro ao carregar os feedbacks.");
    return response.json();
  },

  setFeedbackRead: async (id: string, isRead: boolean, token: string): Promise<Feedback> => {
    const response = await fetch(`${API_URL}/feedback/${id}`, {
      method: "PATCH",
      headers: getAuthHeaders(token),
      body: JSON.stringify({ is_read: isRead }),
    });
    checkAuth(response);
    await ensureOk(response, "Erro ao atualizar o feedback.");
    return response.json();
  },

  deleteFeedback: async (id: string, token: string): Promise<void> => {
    const response = await fetch(`${API_URL}/feedback/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders(token),
    });
    checkAuth(response);
    await ensureOk(response, "Erro ao excluir o feedback.");
  },

  registerVisit: async (visitorId: string, path: string): Promise<void> => {
    await fetch(`${API_URL}/visits/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visitor_id: visitorId, path }),
      keepalive: true,
    });
  },

  /** Sem `days`, soma todo o período. */
  getVisitStats: async (token: string, days: number | null): Promise<VisitStats> => {
    const response = await fetch(`${API_URL}/visits/stats${days ? `?days=${days}` : ""}`, {
      headers: getAuthHeaders(token),
    });
    checkAuth(response);
    await ensureOk(response, "Erro ao carregar os acessos.");
    return response.json();
  },

  uploadImage: async (file: File, token: string): Promise<{ url: string }> => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(`${API_URL}/upload/`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`
      },
      body: formData,
    });
    checkAuth(response);
    await ensureOk(response, "Erro ao fazer upload da imagem");
    const { url } = await response.json();
    return { url: toAbsoluteImage(url)! };
  },
};
