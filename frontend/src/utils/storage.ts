/** Leitura e escrita no localStorage que nunca lançam erro: ele é só um cache, e pode
 *  estar cheio, corrompido ou bloqueado pelo navegador. */
export function readCache<T>(key: string, fallback: T): T {
  try {
    const cached = localStorage.getItem(key);
    return cached ? (JSON.parse(cached) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeCache(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeCache(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Sem acesso ao armazenamento não há o que remover
  }
}
