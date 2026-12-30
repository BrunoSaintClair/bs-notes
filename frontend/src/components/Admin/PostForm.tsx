import { useRef, useState } from "react";
import { FiArrowLeft } from "react-icons/fi";
import type { Tag } from "@/types";
import RichTextEditor from "@/components/Admin/RichTextEditor";
import Switch from "@/components/common/Switch";
import type { PostFormData } from "@/components/Admin/usePostDraft";

interface PostFormProps {
  form: PostFormData;
  isEditing: boolean;
  isDirty: boolean;
  wasRecovered: boolean;
  saveFailed: boolean;
  isSaving: boolean;
  availableTags: Tag[];
  onChange: (patch: Partial<PostFormData>) => void;
  onUploadImage: (file: File) => Promise<string | null>;
  onPreview: () => void;
  onSubmit: (e: React.FormEvent) => void;
  /** Volta à lista; o rascunho continua guardado. */
  onClose: () => void;
  onDiscard: () => void;
}

export default function PostForm({
  form, isEditing, isDirty, wasRecovered, saveFailed, isSaving, availableTags,
  onChange, onUploadImage, onPreview, onSubmit, onClose, onDiscard,
}: PostFormProps) {
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const isLoading = isSaving || isUploadingCover;

  const toggleTag = (id: string) =>
    onChange({ tagIds: form.tagIds.includes(id) ? form.tagIds.filter((t) => t !== id) : [...form.tagIds, id] });

  const handleCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setIsUploadingCover(true);
    const url = await onUploadImage(file);
    if (url) onChange({ image: url });
    input.value = "";
    setIsUploadingCover(false);
  };

  return (
    <form onSubmit={onSubmit} aria-labelledby="post-form-title">
      <button type="button" onClick={onClose} className="inline-flex items-center gap-1.5 py-1 text-sm font-medium text-muted transition-colors duration-150 hover:text-ink">
        <FiArrowLeft aria-hidden="true" /> Artigos
      </button>

      {/* Logo abaixo do cabeçalho do site, para salvar de qualquer ponto do texto */}
      <div className="sticky top-[3.75rem] z-30 -mx-4 mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-page px-4 py-3 sm:-mx-6 sm:px-6">
        <div className="min-w-0">
          <h1 id="post-form-title" className="text-xl font-extrabold tracking-tight sm:text-2xl">{isEditing ? "Editar post" : "Novo post"}</h1>
          <p aria-live="polite" className={`min-h-5 max-w-xl text-[0.8125rem] ${saveFailed ? "text-danger" : "text-muted"}`}>
            {saveFailed
              ? "Não foi possível guardar o rascunho neste navegador. Publique ou copie o texto antes de sair."
              : isDirty && "Rascunho guardado"}
          </p>
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2.5">
          {isDirty && (
            <button type="button" onClick={onDiscard} disabled={isLoading} className="px-2 text-sm font-semibold text-muted transition-colors duration-150 hover:text-danger">
              Descartar
            </button>
          )}
          <button type="button" onClick={onPreview} disabled={isLoading} className="btn">Prévia</button>
          <button type="submit" disabled={isLoading} className="btn btn-primary">
            {isSaving ? "Salvando..." : isEditing ? "Atualizar post" : form.isPublic ? "Publicar post" : "Salvar como privado"}
          </button>
        </div>
      </div>

      {wasRecovered && isDirty && (
        <p className="mb-4 rounded-[10px] bg-accent-soft px-3.5 py-2.5 text-sm text-accent">
          Recuperamos o rascunho que você não chegou a salvar.
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18.5rem]">
        <div className="space-y-4">
          <div>
            <label htmlFor="post-title" className="label">Título</label>
            <input
              id="post-title"
              type="text"
              value={form.title}
              onChange={(e) => onChange({ title: e.target.value })}
              className="field scroll-mt-40 font-semibold"
              placeholder="Ex: Como otimizar queries no banco..."
              required
              disabled={isLoading}
            />
          </div>

          <div>
            <span className="label">Conteúdo</span>
            <RichTextEditor
              content={form.content}
              onContentChange={(content) => onChange({ content })}
              onUploadImage={onUploadImage}
              disabled={isSaving}
            />
          </div>
        </div>

        <section aria-label="Detalhes do post" className="panel space-y-5">
          <div>
            <label htmlFor="post-description" className="label">Descrição</label>
            <textarea
              id="post-description"
              rows={3}
              value={form.description}
              onChange={(e) => onChange({ description: e.target.value })}
              className="field field-sizing-content min-h-[5.5rem] scroll-mt-40"
              placeholder="Um breve resumo do artigo..."
              required
              disabled={isLoading}
            />
          </div>

          <div>
            <span className="label">Imagem de capa</span>
            {form.image && <img src={form.image} alt="Capa atual" className="mb-3 aspect-[16/9] w-full rounded-lg object-cover max-lg:max-w-xs" />}
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => coverInputRef.current?.click()} disabled={isLoading} className="btn">
                {isUploadingCover ? "Enviando..." : form.image ? "Trocar" : "Escolher imagem"}
              </button>
              {form.image && (
                <button type="button" onClick={() => onChange({ image: "" })} disabled={isLoading} className="text-sm font-medium text-muted transition-colors duration-150 hover:text-danger">
                  Remover
                </button>
              )}
            </div>
            <input ref={coverInputRef} type="file" accept="image/*" aria-label="Imagem de capa" onChange={handleCover} hidden />
          </div>

          <div role="group" aria-labelledby="post-tags">
            <span id="post-tags" className="label">Tags</span>
            {availableTags.length === 0 ? (
              <p className="text-sm text-danger">Crie algumas tags primeiro.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {availableTags.map((tag) => {
                  const isSelected = form.tagIds.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => toggleTag(tag.id)}
                      disabled={isLoading}
                      className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors duration-150 ${
                        isSelected ? "border-sky-blue bg-accent-soft text-accent" : "border-line text-muted hover:text-ink"
                      }`}
                    >
                      {tag.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="post-date" className="label">Data de publicação</label>
            <input
              id="post-date"
              type="date"
              value={form.date}
              onChange={(e) => onChange({ date: e.target.value })}
              className="field"
              required
              disabled={isLoading}
            />
          </div>

          <Switch
            label="Público e visível na home"
            checked={form.isPublic}
            onChange={(isPublic) => onChange({ isPublic })}
            disabled={isLoading}
          />
        </section>
      </div>
    </form>
  );
}
