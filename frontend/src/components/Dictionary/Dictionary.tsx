import { useState, useMemo } from "react";
import type { DictionaryItem } from "@/types";
import SearchField from "@/components/common/SearchField";
import { indexLetter, normalize } from "@/utils/text";
import { usePageTitle } from "@/utils/usePageTitle";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#".split("");

const LETTER = "h-8 min-w-8 rounded-lg px-2 text-sm transition-colors duration-150";
const letterColors = (isSelected: boolean) =>
  isSelected ? "bg-accent-soft font-semibold text-accent" : "font-semibold hover:text-accent";

/** Destaca no texto o trecho encontrado pela busca, sem diferenciar acentos. */
function Highlight({ text, query }: { text: string; query: string }) {
  const normalized = normalize(text);
  const start = query ? normalized.indexOf(query) : -1;
  // Com tamanhos diferentes, a posição encontrada não valeria no texto original
  if (start < 0 || normalized.length !== text.length) return text;
  const end = start + query.length;
  return (
    <>
      {text.slice(0, start)}
      <mark className="rounded-[3px] bg-sky-blue/25 text-inherit">{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  );
}

export default function Dictionary({ items }: { items: DictionaryItem[] }) {
  usePageTitle("Dicionário");
  const [selectedLetter, setSelectedLetter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const query = normalize(searchQuery.trim());

  const usedLetters = useMemo(() => new Set(items.map((item) => indexLetter(item.term))), [items]);

  const groupedItems = useMemo(() => {
    const groups: Record<string, DictionaryItem[]> = {};
    items
      .filter((item) => !selectedLetter || indexLetter(item.term) === selectedLetter)
      .filter((item) => normalize(`${item.term} ${item.definition}`).includes(query))
      .sort((a, b) => a.term.localeCompare(b.term))
      .forEach((item) => (groups[indexLetter(item.term)] ??= []).push(item));
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [items, selectedLetter, query]);

  return (
    <main className="page-enter mx-auto w-full max-w-[1168px] flex-1 px-4 py-6 sm:px-6 md:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="page-title">Dicionário</h1>
        <SearchField label="Procurar termo" value={searchQuery} onChange={setSearchQuery} />
      </div>
      <p className="mt-3 text-muted">Termos e conceitos que aparecem nos artigos.</p>

      <div role="group" aria-label="Filtrar por letra" className="mt-6 mb-3 flex flex-wrap gap-0.5">
        <button type="button" aria-pressed={selectedLetter === null} onClick={() => setSelectedLetter(null)} className={`${LETTER} ${letterColors(selectedLetter === null)}`}>
          Todos
        </button>
        {ALPHABET.map((letter) => (
          <button
            key={letter}
            type="button"
            disabled={!usedLetters.has(letter)}
            aria-pressed={selectedLetter === letter}
            onClick={() => setSelectedLetter(letter === selectedLetter ? null : letter)}
            className={`${LETTER} ${usedLetters.has(letter) ? letterColors(selectedLetter === letter) : "text-muted opacity-45"}`}
          >
            {letter}
          </button>
        ))}
      </div>

      {groupedItems.length === 0 && <p className="py-20 text-center text-sm text-muted">Nenhum termo encontrado.</p>}

      {groupedItems.map(([letter, terms]) => (
        <section key={letter} aria-label={`Letra ${letter}`} className="grid grid-cols-[2.25rem_minmax(0,1fr)] border-t border-line py-6 sm:grid-cols-[4rem_minmax(0,1fr)]">
          <h2 className="text-2xl leading-tight font-extrabold text-accent">{letter}</h2>
          <dl className="space-y-5">
            {terms.map((item) => (
              <div key={item.id} className="gap-6 leading-relaxed sm:grid sm:grid-cols-[13rem_minmax(0,1fr)]">
                <dt className="font-heading font-bold wrap-break-word"><Highlight text={item.term} query={query} /></dt>
                <dd className="text-[0.9375rem] text-muted wrap-break-word"><Highlight text={item.definition} query={query} /></dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </main>
  );
}
