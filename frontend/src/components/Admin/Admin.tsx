import { useState, useEffect, useCallback } from "react";
import type { PostSummary, Tag, DictionaryItem } from "@/types";
import { api, AuthExpiredError, PermissionDeniedError } from "@/services/api";
import ConfirmDialog, { type ConfirmOptions } from "@/components/common/ConfirmDialog";
import PostForm from "@/components/Admin/PostForm";
import PostList from "@/components/Admin/PostList";
import PostPreview from "@/components/Admin/PostPreview";
import TagManager from "@/components/Admin/TagManager";
import DictionaryManager from "@/components/Admin/DictionaryManager";
import FeedbackList from "@/components/Admin/FeedbackList";
import VisitStats from "@/components/Admin/VisitStats";
import { usePostDraft } from "@/components/Admin/usePostDraft";
import { compressImage } from "@/utils/compressImage";
import { indexLetter } from "@/utils/text";
import { usePageTitle } from "@/utils/usePageTitle";

interface AdminProps {
  token: string;
  tags: Tag[];
  dictionaryItems: DictionaryItem[];
  refreshData: () => Promise<void>;
  showToast: (message: string, type?: "error" | "success" | "warning" | "info") => void;
  onSessionExpired: () => void;
  onPermissionDenied: () => void;
}

type Tab = "posts" | "tags" | "dictionary" | "feedbacks" | "visits";

const TAB_LABELS: Record<Tab, string> = { posts: "Posts", tags: "Tags", dictionary: "Dicionário", feedbacks: "Feedbacks", visits: "Acessos" };

export default function Admin({ token, tags, dictionaryItems, refreshData, showToast, onSessionExpired, onPermissionDenied }: AdminProps) {
  usePageTitle("Admin");

  const [adminPosts, setAdminPosts] = useState<PostSummary[]>([]);
  const [isLoadingAdminPosts, setIsLoadingAdminPosts] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("posts");
  const [confirm, setConfirm] = useState<ConfirmOptions | null>(null);

  const [unreadFeedbacks, setUnreadFeedbacks] = useState(0);

  const draft = usePostDraft();
  const [isSavingPost, setIsSavingPost] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const [tagName, setTagName] = useState("");
  const [isLoadingTag, setIsLoadingTag] = useState(false);

  const [editingTermId, setEditingTermId] = useState<string | null>(null);
  const [term, setTerm] = useState("");
  const [definition, setDefinition] = useState("");
  const [isLoadingDictionary, setIsLoadingDictionary] = useState(false);

  const handleError = useCallback((error: unknown, fallback: string) => {
    if (error instanceof AuthExpiredError) return onSessionExpired();
    if (error instanceof PermissionDeniedError) return onPermissionDenied();
    console.error(error);
    // TypeError é como o fetch relata falta de conexão, em inglês
    showToast(error instanceof Error && !(error instanceof TypeError) ? error.message : fallback, "error");
  }, [onSessionExpired, onPermissionDenied, showToast]);

  const fetchAdminPosts = useCallback(async () => {
    try {
      setAdminPosts(await api.getAdminPosts(token));
    } catch (error) {
      handleError(error, "Erro ao carregar os posts.");
    } finally {
      setIsLoadingAdminPosts(false);
    }
  }, [token, handleError]);

  useEffect(() => {
    fetchAdminPosts();
  }, [fetchAdminPosts]);

  useEffect(() => {
    // Só alimenta o número na aba: se falhar, a própria aba mostra o erro ao ser aberta
    api.getFeedbacks(token, 1, true).then((page) => setUnreadFeedbacks(page.unread)).catch(() => {});
  }, [token]);

  const refreshAll = () => Promise.all([refreshData(), fetchAdminPosts()]);

  /** Executa a ação direto ou, se houver texto não salvo, pergunta antes. */
  const guardDraft = (action: () => void) => {
    if (!draft.isDirty) return action();
    setConfirm({
      title: "Descartar o que você escreveu?",
      message: `As alterações em "${draft.form.title || "post sem título"}" ainda não foram salvas e serão perdidas.`,
      confirmLabel: "Descartar",
      onConfirm: action,
    });
  };

  const handleUploadImage = useCallback(async (file: File): Promise<string | null> => {
    try {
      return (await api.uploadImage(await compressImage(file), token)).url;
    } catch (error) {
      handleError(error, "Erro ao enviar a imagem.");
      return null;
    }
  }, [token, handleError]);

  const handleEditPost = (post: PostSummary) => guardDraft(async () => {
    try {
      draft.edit(await api.getPost(post.id, token));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      handleError(error, "Erro ao abrir o post.");
    }
  });

  const handleSubmitPost = async (e: React.FormEvent) => {
    e.preventDefault();
    const { title, description, content, image, date, tagIds, isPublic } = draft.form;

    if (!title.trim() || !description.trim()) return showToast("Preencha o título e a descrição.", "warning");
    if (!content) return showToast("O conteúdo do artigo está vazio.", "warning");
    if (tagIds.length === 0) return showToast("Selecione pelo menos uma tag para o post.", "warning");

    const payload = { title: title.trim(), description: description.trim(), content, image, date, tag_ids: tagIds, is_public: isPublic };
    try {
      setIsSavingPost(true);
      if (draft.editingId) await api.updatePost(draft.editingId, payload, token);
      else await api.createPost(payload, token);

      showToast(draft.editingId ? "Post atualizado." : isPublic ? "Post publicado." : "Post salvo como privado.", "success");
      draft.reset();
      await refreshAll();
    } catch (error) {
      handleError(error, "Erro ao salvar o post. Seu rascunho continua guardado.");
    } finally {
      setIsSavingPost(false);
    }
  };

  const confirmDelete = (title: string, message: string, remove: () => Promise<void>, success: string) => {
    setConfirm({
      title,
      message,
      confirmLabel: "Excluir",
      onConfirm: async () => {
        try {
          await remove();
          showToast(success, "success");
          await refreshAll();
        } catch (error) {
          handleError(error, "Erro ao excluir.");
        }
      },
    });
  };

  const handleDeletePost = (post: PostSummary) => confirmDelete(
    "Excluir este post?",
    `"${post.title}" será apagado de vez. Para só tirar do ar, edite o post e desmarque a opção de torná-lo público.`,
    async () => {
      await api.deletePost(post.id, token);
      if (draft.editingId === post.id) draft.reset();
    },
    "Post excluído.",
  );

  const handleDeleteTag = (tag: Tag) => {
    const uses = adminPosts.filter((p) => p.tags.some((t) => t.id === tag.id)).length;
    confirmDelete(
      `Excluir a tag "${tag.name}"?`,
      uses === 0 ? "Nenhum post usa esta tag." : `Ela será removida de ${uses} ${uses === 1 ? "post" : "posts"}. Os posts continuam no ar.`,
      async () => {
        await api.deleteTag(tag.id, token);
        if (draft.form.tagIds.includes(tag.id)) draft.update({ tagIds: draft.form.tagIds.filter((id) => id !== tag.id) });
      },
      "Tag excluída.",
    );
  };

  const handleCreateTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagName.trim()) return;
    try {
      setIsLoadingTag(true);
      await api.createTag({ name: tagName.trim() }, token);
      setTagName("");
      showToast("Tag criada.", "success");
      await refreshData();
    } catch (error) {
      handleError(error, "Erro ao criar a tag.");
    } finally {
      setIsLoadingTag(false);
    }
  };

  const fillTermForm = (item: DictionaryItem | null) => {
    setEditingTermId(item?.id ?? null);
    setTerm(item?.term ?? "");
    setDefinition(item?.definition ?? "");
  };

  const handleSubmitTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!term.trim() || !definition.trim()) return;
    const payload = { term: term.trim(), definition: definition.trim(), letter: indexLetter(term) };
    try {
      setIsLoadingDictionary(true);
      if (editingTermId) await api.updateDictionaryItem(editingTermId, payload, token);
      else await api.createDictionaryItem(payload, token);
      showToast(editingTermId ? "Termo atualizado." : "Termo criado.", "success");
      fillTermForm(null);
      await refreshData();
    } catch (error) {
      handleError(error, "Erro ao salvar o termo.");
    } finally {
      setIsLoadingDictionary(false);
    }
  };

  const handleDeleteTerm = (item: DictionaryItem) => confirmDelete(
    `Excluir o termo "${item.term}"?`,
    "Ele sairá do dicionário e deixará de ser destacado nos artigos.",
    async () => {
      await api.deleteDictionaryItem(item.id, token);
      if (editingTermId === item.id) fillTermForm(null);
    },
    "Termo excluído.",
  );

  return (
    <main className="flex-1 w-full container mx-auto p-4">
      <h1 className="text-2xl font-bold mt-4 mb-6 flex justify-center dark:text-gray-100">Painel Administrativo</h1>

      <div className="flex gap-4 mb-8 border-b border-gray-200 dark:border-gray-800 pb-2 overflow-x-auto">
        {(Object.keys(TAB_LABELS) as Tab[]).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 whitespace-nowrap transition-colors ${
              activeTab === tab
                ? "font-bold text-blue-600 dark:text-sky-blue border-b-2 border-blue-600 dark:border-sky-blue"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 cursor-pointer"
            }`}
          >
            {TAB_LABELS[tab]}
            {tab === "feedbacks" && unreadFeedbacks > 0 && (
              <span className="relative ml-2 px-2 py-0.5 rounded-full bg-blue-600 text-white text-xs font-bold">
                {unreadFeedbacks}<span className="sr-only"> não lidos</span>
              </span>
            )}
          </button>
        ))}
      </div>

      {activeTab === "posts" && (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-8">
          <PostForm
            form={draft.form}
            isEditing={draft.editingId !== null}
            isDirty={draft.isDirty}
            wasRecovered={draft.wasRecovered}
            saveFailed={draft.saveFailed}
            isSaving={isSavingPost}
            availableTags={tags}
            onChange={draft.update}
            onUploadImage={handleUploadImage}
            onPreview={() => setIsPreviewOpen(true)}
            onSubmit={handleSubmitPost}
            onCancel={() => guardDraft(draft.reset)}
          />
          <PostList
            posts={adminPosts}
            isLoading={isLoadingAdminPosts}
            onEdit={handleEditPost}
            onDelete={handleDeletePost}
          />
        </div>
      )}

      {activeTab === "tags" && (
        <TagManager
          tags={tags}
          tagName={tagName}
          isLoading={isLoadingTag}
          onTagNameChange={setTagName}
          onCreate={handleCreateTag}
          onDelete={handleDeleteTag}
        />
      )}

      {activeTab === "dictionary" && (
        <DictionaryManager
          items={dictionaryItems}
          isEditing={editingTermId !== null}
          term={term}
          definition={definition}
          isLoading={isLoadingDictionary}
          onTermChange={setTerm}
          onDefinitionChange={setDefinition}
          onSubmit={handleSubmitTerm}
          onEdit={(item) => {
            fillTermForm(item);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onCancelEdit={() => fillTermForm(null)}
          onDelete={handleDeleteTerm}
        />
      )}

      {activeTab === "feedbacks" && (
        <FeedbackList token={token} onError={handleError} onConfirm={setConfirm} onUnreadChange={setUnreadFeedbacks} />
      )}

      {activeTab === "visits" && <VisitStats token={token} onError={handleError} />}

      {isPreviewOpen && (
        <PostPreview form={draft.form} tags={tags} dictionaryItems={dictionaryItems} onClose={() => setIsPreviewOpen(false)} />
      )}
      {confirm && <ConfirmDialog {...confirm} onClose={() => setConfirm(null)} />}
    </main>
  );
}
