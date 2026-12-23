const COMBINING_MARKS = /[\u0300-\u036f]/g;

export function stripAccents(text: string): string {
  return text.normalize("NFD").replace(COMBINING_MARKS, "");
}

/** Para comparar textos sem diferenciar acentos nem maiúsculas. */
export function normalize(text: string): string {
  return stripAccents(text).toLowerCase();
}

/** Letra do índice do dicionário: "Índice" fica em "I"; números e símbolos, em "#". */
export function indexLetter(term: string): string {
  const letter = stripAccents(term.trim()).charAt(0).toUpperCase();
  return letter >= "A" && letter <= "Z" ? letter : "#";
}
