import { useRef, useState } from "react";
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
  onCancel: () => void;
}

export default function PostForm({
  form, isEditing, isDirty, wasRecovered, saveFailed, isSaving, availableTags,
  onChange, onUploadImage, onPreview, onSubmit, onCancel,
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
    <section aria-labelledby="post-form-title" className="panel">
      <h2 id="post-form-title" className="mb-5 text-lg font-bold tracking-tight">{isEditing ? "Editar post" : "Novo post"}</h2>

      {wasRecovered && isDirty && (
        <p className="mb-4 rounded-[10px] bg-accent-soft px-3.5 py-2.5 text-sm text-accent">
          Recuperamos o rascunho que você não chegou a salvar.
        </p>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="post-title" className="label">Título</label>
          <input
            id="post-title"
            type="text"
            value={form.title}
            onChange={(e) => onChange({ title: e.target.value })}
            className="field"
            placeholder="Ex: Como otimizar queries no banco..."
            required
            disabled={isLoading}
          />
        </div>

        <div>
          <label htmlFor="post-description" className="label">Descrição</label>
          <textarea
            id="post-description"
            rows={2}
            value={form.description}
            onChange={(e) => onChange({ description: e.target.value })}
            className="field field-sizing-content min-h-[4.25rem]"
            placeholder="Um breve resumo do artigo..."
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

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <span className="label">Imagem de capa</span>
            <div className="flex flex-wrap items-center gap-3">
              {form.image && <img src={form.image} alt="Capa atual" className="h-14 w-[5.5rem] rounded-lg object-cover" />}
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

        <Switch
          label="Público e visível na home"
          checked={form.isPublic}
          onChange={(isPublic) => onChange({ isPublic })}
          disabled={isLoading}
        />

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <p aria-live="polite" className={`mr-auto text-[0.8125rem] ${saveFailed ? "text-danger" : "text-muted"}`}>
            {saveFailed
              ? "Não foi possível guardar o rascunho neste navegador. Publique ou copie o texto antes de sair."
              : isDirty && "Rascunho guardado"}
          </p>
          {(isEditing || isDirty) && (
            <button type="button" onClick={onCancel} disabled={isLoading} className="px-2 text-sm font-semibold text-muted transition-colors duration-150 hover:text-danger">
              {isDirty ? "Descartar" : "Cancelar"}
            </button>
          )}
          <button type="button" onClick={onPreview} disabled={isLoading} className="btn">Prévia</button>
          <button type="submit" disabled={isLoading} className="btn btn-primary">
            {isSaving ? "Salvando..." : isEditing ? "Atualizar post" : form.isPublic ? "Publicar post" : "Salvar como privado"}
          </button>
        </div>
      </form>
    </section>
  );
}
