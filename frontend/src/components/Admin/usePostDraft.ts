import { useCallback, useRef, useState } from "react";
import type { Post } from "@/types";
import { todayLocal } from "@/utils/date";
import { readCache, removeCache, writeCache } from "@/utils/storage";

const DRAFT_KEY = "bs_post_draft";

export interface PostFormData {
  title: string;
  description: string;
  content: string;
  image: string;
  date: string;
  tagIds: string[];
  isPublic: boolean;
}

interface Draft {
  editingId: string | null;
  form: PostFormData;
  /** Estado inicial do formulário, para saber se há algo não salvo. */
  baseline: PostFormData;
}

const blankForm = (): PostFormData => ({
  title: "", description: "", content: "", image: "", date: todayLocal(), tagIds: [], isPublic: true,
});

const blankDraft = (): Draft => {
  const form = blankForm();
  return { editingId: null, form, baseline: form };
};

const hasChanges = ({ form, baseline }: Draft) => JSON.stringify(form) !== JSON.stringify(baseline);

/** Formulário de post salvo no navegador a cada alteração, até ser publicado ou descartado. */
export function usePostDraft() {
  const [draft, setDraft] = useState<Draft>(() => readCache<Draft | null>(DRAFT_KEY, null) ?? blankDraft());
  const [wasRecovered, setWasRecovered] = useState(() => hasChanges(draft));
  const [saveFailed, setSaveFailed] = useState(false);
  // Uploads terminam depois de outras edições: a ref garante que partam do estado atual
  const latest = useRef(draft);

  const commit = useCallback((next: Draft) => {
    latest.current = next;
    setDraft(next);
    if (hasChanges(next)) {
      setSaveFailed(!writeCache(DRAFT_KEY, next));
    } else {
      removeCache(DRAFT_KEY);
      setSaveFailed(false);
    }
  }, []);

  const update = useCallback((patch: Partial<PostFormData>) => {
    commit({ ...latest.current, form: { ...latest.current.form, ...patch } });
  }, [commit]);

  const reset = useCallback(() => {
    commit(blankDraft());
    setWasRecovered(false);
  }, [commit]);

  const edit = useCallback((post: Post) => {
    const form: PostFormData = {
      title: post.title,
      description: post.description,
      content: post.content,
      image: post.image ?? "",
      date: post.date,
      tagIds: post.tags.map((t) => t.id),
      isPublic: post.is_public,
    };
    commit({ editingId: post.id, form, baseline: form });
    setWasRecovered(false);
  }, [commit]);

  return { form: draft.form, editingId: draft.editingId, isDirty: hasChanges(draft), wasRecovered, saveFailed, update, reset, edit };
}
