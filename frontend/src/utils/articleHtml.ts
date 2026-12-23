import type { DictionaryItem } from "@/types";
import { normalize } from "@/utils/text";

export interface Heading {
  id: string;
  text: string;
  level: number;
}

const NO_TERMS_INSIDE = "a, code, pre, h1, h2, h3";
const WORD_CHAR = /[\p{L}\p{N}_]/u;

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function addHeadingIds(root: HTMLElement): Heading[] {
  const used = new Set<string>();
  const headings: Heading[] = [];

  root.querySelectorAll<HTMLElement>("h1, h2, h3").forEach((el) => {
    const text = el.textContent?.trim() ?? "";
    if (!text) return;
    const base = normalize(text).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "secao";
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    el.id = id;
    headings.push({ id, text, level: Number(el.tagName[1]) });
  });

  return headings;
}

/** Formas pelas quais um termo aparece no texto: "API (Application Programming Interface)"
 *  vale também como "API" e como "Application Programming Interface". */
function termForms(term: string): string[] {
  const match = term.trim().match(/^(.+?)\s*\((.+)\)$/);
  return match ? [match[1].trim(), match[2].trim()] : [term.trim()];
}

/** Marca a primeira ocorrência de cada termo do dicionário no texto. */
function markTerms(root: HTMLElement, items: DictionaryItem[]) {
  const forms = new Map<string, { form: string; item: DictionaryItem }>();
  for (const item of items) {
    for (const form of termForms(item.term)) {
      if (form && !forms.has(form.toLowerCase())) forms.set(form.toLowerCase(), { form, item });
    }
  }
  if (forms.size === 0) return;
  const marked = new Set<string>();

  // Os mais longos primeiro, para "Juros Compostos" ganhar de "Juros". O "s" aceita o plural
  const alternatives = [...forms.keys()].sort((a, b) => b.length - a.length).map(escapeRegExp).join("|");
  const pattern = new RegExp(`(${alternatives})s?(?![\\p{L}\\p{N}_])`, "giu");

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (!node.parentElement?.closest(NO_TERMS_INSIDE)) textNodes.push(node);
  }

  for (const node of textNodes) {
    const text = node.data;
    const fragment = document.createDocumentFragment();
    let consumed = 0;

    for (const match of text.matchAll(pattern)) {
      const found = forms.get(match[1].toLowerCase());
      if (!found || marked.has(found.item.id)) continue;
      if (match.index > 0 && WORD_CHAR.test(text[match.index - 1])) continue;
      // Siglas curtas exigem a grafia exata: "IA" não deve marcar o verbo "ia"
      if (found.form.length <= 3 && match[1] !== found.form) continue;

      const mark = document.createElement("span");
      mark.className = "dict-term";
      mark.dataset.termId = found.item.id;
      mark.tabIndex = 0;
      mark.setAttribute("role", "button");
      mark.textContent = match[0];
      fragment.append(text.slice(consumed, match.index), mark);
      consumed = match.index + match[0].length;
      marked.add(found.item.id);
    }

    if (consumed > 0) {
      fragment.append(text.slice(consumed));
      node.replaceWith(fragment);
    }
  }
}

export function prepareArticle(html: string, items: DictionaryItem[]): { html: string; headings: Heading[] } {
  const root = new DOMParser().parseFromString(html, "text/html").body;
  const headings = addHeadingIds(root);
  markTerms(root, items);
  root.querySelectorAll("img").forEach((img) => img.setAttribute("loading", "lazy"));
  return { html: root.innerHTML, headings };
}
