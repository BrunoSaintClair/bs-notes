export interface Tag {
  id: string;
  name: string;
}

/** Post como vem nas listagens, sem o texto do artigo. */
export interface PostSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  image?: string;
  tags: Tag[];
  date: string;
  is_public: boolean;
  reading_minutes: number;
}

export interface Post extends PostSummary {
  content: string;
}

export interface DictionaryItem {
  id: string;
  term: string;
  definition: string;
  letter: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  is_admin: boolean;
}

export interface PostCreate {
  title: string;
  description: string;
  content: string;
  image?: string;
  date: string;
  tag_ids: string[];
  is_public: boolean;
}

export interface DictionaryItemCreate {
  term: string;
  definition: string;
  letter: string;
}

export interface PostVisits {
  id: string;
  slug: string;
  title: string;
  /** Pessoas diferentes que abriram o artigo. */
  visitors: number;
  /** Total de vezes que ele foi aberto. */
  views: number;
}

export interface VisitStats {
  /** Dia do primeiro acesso registrado. */
  since: string | null;
  visitors: number;
  views: number;
  posts: PostVisits[];
}

export interface TagCreate {
  name: string;
}
