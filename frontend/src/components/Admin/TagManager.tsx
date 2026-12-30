import { FiTrash2 } from "react-icons/fi";
import type { Tag } from "@/types";

interface TagManagerProps {
  tags: Tag[];
  tagName: string;
  isLoading: boolean;
  onTagNameChange: (name: string) => void;
  onCreate: (e: React.FormEvent) => void;
  onDelete: (tag: Tag) => void;
}

export default function TagManager({ tags, tagName, isLoading, onTagNameChange, onCreate, onDelete }: TagManagerProps) {
  return (
    <div>
      <form onSubmit={onCreate} className="mb-4 flex gap-2.5">
        <input
          type="text"
          aria-label="Nome da tag"
          value={tagName}
          onChange={(e) => onTagNameChange(e.target.value)}
          className="field h-10 min-w-0 py-0"
          placeholder="Ex: Investimentos, System Design, Livros..."
          required
          disabled={isLoading}
        />
        <button type="submit" disabled={isLoading} className="btn btn-primary">{isLoading ? "Criando..." : "Criar tag"}</button>
      </form>

      {tags.length === 0 ? (
        <p className="py-12 text-center text-muted">Nenhuma tag cadastrada.</p>
      ) : (
        <ul>
          {tags.map((tag) => (
            <li key={tag.id} className="flex items-center justify-between gap-4 border-t border-line py-2">
              <span className="min-w-0 font-medium wrap-break-word">{tag.name}</span>
              <button type="button" onClick={() => onDelete(tag)} className="icon-btn hover:text-danger" title="Excluir tag" aria-label={`Excluir a tag ${tag.name}`}>
                <FiTrash2 aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
