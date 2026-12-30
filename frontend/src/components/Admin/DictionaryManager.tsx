import { FiEdit2, FiTrash2 } from "react-icons/fi";
import type { DictionaryItem } from "@/types";

interface DictionaryManagerProps {
  items: DictionaryItem[];
  isEditing: boolean;
  term: string;
  definition: string;
  isLoading: boolean;
  onTermChange: (value: string) => void;
  onDefinitionChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onEdit: (item: DictionaryItem) => void;
  onCancelEdit: () => void;
  onDelete: (item: DictionaryItem) => void;
}

export default function DictionaryManager({
  items, isEditing, term, definition, isLoading,
  onTermChange, onDefinitionChange, onSubmit, onEdit, onCancelEdit, onDelete
}: DictionaryManagerProps) {
  return (
    <div>
      <form onSubmit={onSubmit} className="mb-5 grid items-start gap-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]">
        <input
          type="text"
          aria-label="Termo"
          value={term}
          onChange={(e) => onTermChange(e.target.value)}
          className="field"
          placeholder="Ex: API, Backend, Juros Compostos..."
          required
          disabled={isLoading}
        />
        <textarea
          aria-label="Definição"
          rows={1}
          value={definition}
          onChange={(e) => onDefinitionChange(e.target.value)}
          className="field field-sizing-content"
          placeholder="Digite a definição do termo..."
          required
          disabled={isLoading}
        />
        <div className="flex gap-2.5">
          <button type="submit" disabled={isLoading} className="btn btn-primary h-[2.875rem]">
            {isLoading ? "Salvando..." : isEditing ? "Atualizar termo" : "Criar termo"}
          </button>
          {isEditing && (
            <button type="button" onClick={onCancelEdit} disabled={isLoading} className="btn h-[2.875rem]">Cancelar</button>
          )}
        </div>
      </form>

      {items.length === 0 ? (
        <p className="py-12 text-center text-muted">Nenhum termo cadastrado.</p>
      ) : (
        <ul>
          {[...items].sort((a, b) => a.term.localeCompare(b.term)).map((item) => (
            <li key={item.id} className="flex items-center gap-2 border-t border-line py-3">
              <div className="min-w-0 flex-1 pr-2">
                <h3 className="font-sans font-semibold wrap-break-word">{item.term}</h3>
                <p className="mt-0.5 text-sm leading-normal text-muted wrap-break-word">{item.definition}</p>
              </div>
              <button type="button" onClick={() => onEdit(item)} className="icon-btn" title="Editar termo" aria-label={`Editar o termo ${item.term}`}>
                <FiEdit2 aria-hidden="true" />
              </button>
              <button type="button" onClick={() => onDelete(item)} className="icon-btn hover:text-danger" title="Excluir termo" aria-label={`Excluir o termo ${item.term}`}>
                <FiTrash2 aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
