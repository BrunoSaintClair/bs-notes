import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import type { PostSummary, Tag, DictionaryItem } from "@/types";
import { api, AuthExpiredError, PermissionDeniedError } from "@/services/api";
import ConfirmDialog, { type ConfirmOptions } from "@/components/common/ConfirmDialog";
import SegmentedControl from "@/components/common/SegmentedControl";
import PostForm from "@/components/Admin/PostForm";
import PostList from "@/components/Admin/PostList";
import PostPreview from "@/components/Admin/PostPreview";
import TagManager from "@/components/Admin/TagManager";
import DictionaryManager from "@/components/Admin/DictionaryManager";
import FeedbackList from "@/components/Admin/FeedbackList";
import VisitStats from "@/components/Admin/VisitStats";
import { usePostDraft } from "@/components/Admin/usePostDraft";
import { compressImage } from "@/utils/compressImage";
import { scrollBehavior } from "@/utils/motion";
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

const TABS: { value: Tab; label: string }[] = [
  { value: "posts", label: "Posts" },
  { value: "tags", label: "Tags" },
  { value: "dictionary", label: "Dicionário" },
  { value: "feedbacks", label: "Feedbacks" },
  { value: "visits", label: "Acessos" },
];

export default function Admin({ token, tags, dictionaryItems, refreshData, showToast, onSessionExpired, onPermissionDenied }: AdminProps) {
  usePageTitle("Admin");

  const [adminPosts, setAdminPosts] = useState<PostSummary[]>([]);
  const [isLoadingAdminPosts, setIsLoadingAdminPosts] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("posts");
  const [confirm, setConfirm] = useState<ConfirmOptions | null>(null);

  const [unreadFeedbacks, setUnreadFeedbacks] = useState(0);

  // Na URL, para o "voltar" do navegador levar do editor à lista
  const [searchParams, setSearchParams] = useSearchParams();
  const isEditorOpen = searchParams.get("tela") === "editor";
  const openEditor = () => setSearchParams({ tela: "editor" });
  const closeEditor = () => setSearchParams({});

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

  const handleNewPost = () => guardDraft(() => {
    draft.reset();
    openEditor();
  });

  const handleEditPost = (post: PostSummary) => {
    // O rascunho já é deste post: continua de onde parou
    if (draft.isDirty && draft.editingId === post.id) return openEditor();
    guardDraft(async () => {
      try {
        draft.edit(await api.getPost(post.id, token));
        openEditor();
      } catch (error) {
        handleError(error, "Erro ao abrir o post.");
      }
    });
  };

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
      closeEditor();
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
    `"${post.title}" será apagado de vez. Para só tirar do ar, edite o post e desmarque “Público e visível na home”.`,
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

  const dialogs = (
    <>
      {isPreviewOpen && (
        <PostPreview form={draft.form} tags={tags} dictionaryItems={dictionaryItems} onClose={() => setIsPreviewOpen(false)} />
      )}
      {confirm && <ConfirmDialog {...confirm} onClose={() => setConfirm(null)} />}
    </>
  );

  if (isEditorOpen) {
    return (
      <main key="editor" className="page-enter mx-auto w-full max-w-[1168px] flex-1 px-4 py-6 sm:px-6">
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
          onClose={closeEditor}
          onDiscard={() => guardDraft(() => {
            draft.reset();
            closeEditor();
          })}
        />
        {dialogs}
      </main>
    );
  }

  return (
    <main key="panel" className="page-enter mx-auto w-full max-w-[1168px] flex-1 px-4 py-6 sm:px-6 md:py-10">
      <h1 className="page-title mb-4">Painel</h1>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <SegmentedControl
          label="Seções do painel"
          options={TABS.map((tab) => tab.value === "feedbacks" ? { ...tab, badge: { count: unreadFeedbacks, label: "não lidos" } } : tab)}
          value={activeTab}
          onChange={setActiveTab}
        />
        {activeTab === "posts" && <button type="button" onClick={handleNewPost} className="btn btn-primary">Novo post</button>}
      </div>

      {activeTab === "posts" && (
        <>
          {draft.isDirty && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-2xl bg-accent-soft px-4 py-3">
              <p className="min-w-0 text-sm wrap-anywhere">
                <span className="font-semibold">Rascunho não salvo:</span> {draft.form.title || "post sem título"}
              </p>
              <button type="button" onClick={openEditor} className="btn">Continuar rascunho</button>
            </div>
          )}
          <PostList posts={adminPosts} isLoading={isLoadingAdminPosts} onEdit={handleEditPost} onDelete={handleDeletePost} />
        </>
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
            window.scrollTo({ top: 0, behavior: scrollBehavior() });
          }}
          onCancelEdit={() => fillTermForm(null)}
          onDelete={handleDeleteTerm}
        />
      )}

      {activeTab === "feedbacks" && (
        <FeedbackList token={token} onError={handleError} onConfirm={setConfirm} onUnreadChange={setUnreadFeedbacks} />
      )}

      {activeTab === "visits" && <VisitStats token={token} onError={handleError} />}

      {dialogs}
    </main>
  );
}
