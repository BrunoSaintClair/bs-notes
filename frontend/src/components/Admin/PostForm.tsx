import { useState } from "react";
import { FaEdit, FaEye, FaPlus } from "react-icons/fa";
import type { Tag } from "@/types";
import RichTextEditor from "@/components/Admin/RichTextEditor";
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
    <div className="bg-white dark:bg-gray-900 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-800 h-fit">
      <h2 className="text-xl font-bold mb-6 text-gray-800 dark:text-gray-100 flex items-center gap-2">
        {isEditing ? (
          <><FaEdit className="text-sm" /> Editar Post</>
        ) : (
          <><FaPlus className="text-sm" /> Novo Post</>
        )}
      </h2>

      {wasRecovered && isDirty && (
        <p className="mb-4 px-3 py-2 rounded text-sm bg-sky-50 dark:bg-sky-900/20 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800/50">
          Recuperamos o rascunho que você não chegou a salvar.
        </p>
      )}

      <form onSubmit={onSubmit} className="flex flex-col gap-4">

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Título</label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => onChange({ title: e.target.value })}
            className="w-full p-2 bg-transparent border border-gray-300 dark:border-gray-700 dark:text-gray-100 rounded focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            placeholder="Ex: Como otimizar queries no banco..."
            required
            disabled={isLoading}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descrição</label>
          <textarea
            value={form.description}
            onChange={(e) => onChange({ description: e.target.value })}
            className="w-full p-2 bg-transparent border border-gray-300 dark:border-gray-700 dark:text-gray-100 rounded focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none h-24"
            placeholder="Um breve resumo do artigo..."
            required
            disabled={isLoading}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Conteúdo (Artigo)</label>
          <RichTextEditor
            content={form.content}
            onContentChange={(content) => onChange({ content })}
            onUploadImage={onUploadImage}
            disabled={isSaving}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Imagem de Capa</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleCover}
              className="w-full p-2 bg-transparent border border-gray-300 dark:border-gray-700 dark:text-gray-100 rounded focus:ring-2 focus:ring-blue-500 outline-none transition-all file:mr-4 file:py-1 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              disabled={isLoading}
            />
            {isUploadingCover && <p role="status" className="mt-2 text-sm text-gray-500">Enviando capa...</p>}
            {form.image && (
              <div className="mt-2 relative flex flex-col items-center justify-center border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-lg p-2 bg-gray-50 dark:bg-gray-800/50">
                <img
                  src={form.image}
                  alt="Preview"
                  className="max-h-48 rounded shadow-md object-contain"
                  />
                <button type="button" onClick={() => onChange({ image: "" })} disabled={isLoading} className="text-xs text-gray-500 dark:text-gray-400 hover:text-red-500 mt-2 cursor-pointer">Remover capa</button>
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Data de Publicação</label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => onChange({ date: e.target.value })}
              className="w-full p-2 bg-transparent border border-gray-300 dark:border-gray-700 dark:text-gray-100 rounded focus:ring-2 focus:ring-blue-500 outline-none transition-all dark:scheme-dark"
              required
              disabled={isLoading}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Tags do Post</label>
          {availableTags.length === 0 ? (
            <p className="text-sm text-red-500 italic">Crie algumas tags primeiro.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {availableTags.map(tag => (
                <button
                  key={tag.id}
                  type="button"
                  aria-pressed={form.tagIds.includes(tag.id)}
                  onClick={() => toggleTag(tag.id)}
                  disabled={isLoading}
                  className={`px-3 py-1 rounded-full text-sm font-medium transition-colors border cursor-pointer ${
                    form.tagIds.includes(tag.id)
                      ? "bg-blue-100 dark:bg-sky-blue/20 text-blue-700 dark:text-sky-blue border-blue-300 dark:border-sky-blue"
                      : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-700"
                  }`}
                >
                  {tag.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 mt-2">
          <input
            type="checkbox"
            id="is_public"
            checked={form.isPublic}
            onChange={(e) => onChange({ isPublic: e.target.checked })}
            className="w-4 h-4 text-blue-600 dark:text-sky-blue border-gray-300 dark:border-gray-700 rounded focus:ring-blue-500 dark:focus:ring-sky-blue cursor-pointer"
            disabled={isLoading}
          />
          <label htmlFor="is_public" className="text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer">
            Tornar post público e visível na Home
          </label>
        </div>

        <p aria-live="polite" className={`text-xs ${saveFailed ? "text-red-500" : "text-gray-500 dark:text-gray-400"}`}>
          {saveFailed
            ? "Não foi possível guardar o rascunho neste navegador. Publique ou copie o texto antes de sair."
            : isDirty && "Rascunho guardado neste navegador."}
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={isLoading}
            className={`flex-1 ${isEditing ? 'bg-blue-600 hover:bg-blue-700' : 'bg-green-600 hover:bg-green-700'} text-white font-bold py-2 px-4 rounded transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isSaving ? "Salvando..." : isEditing ? "Atualizar Post" : form.isPublic ? "Publicar Post" : "Salvar como privado"}
          </button>
          <button
            type="button"
            onClick={onPreview}
            disabled={isLoading}
            className="bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-100 font-bold py-2 px-4 rounded transition-colors cursor-pointer flex items-center gap-2"
          >
            <FaEye /> Prévia
          </button>
          {(isEditing || isDirty) && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isLoading}
              className="text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 font-bold py-2 px-4 rounded transition-colors cursor-pointer"
            >
              {isDirty ? "Descartar" : "Cancelar"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
