import { useEffect } from "react";
import { api } from "@/services/api";
import { readCache, writeCache } from "@/utils/storage";

const VISITOR_KEY = "bs_visitor_id";
const IGNORE_KEY = "bs_ignore_visits";

// Também fica em memória, para quem bloqueia o armazenamento não virar uma pessoa por página
let visitorId: string | null = null;

function getVisitorId(): string {
  if (!visitorId) {
    visitorId = readCache<string | null>(VISITOR_KEY, null) ?? crypto.randomUUID();
    writeCache(VISITOR_KEY, visitorId);
  }
  return visitorId;
}

/** Registra cada página aberta. O navegador em que o admin já entrou nunca é contado,
 *  mesmo depois de sair ou de a sessão expirar. */
export function useVisitCounter(pathname: string, isAdmin: boolean): void {
  useEffect(() => {
    if (isAdmin) writeCache(IGNORE_KEY, true);
  }, [isAdmin]);

  useEffect(() => {
    if (pathname === "/admin" || readCache(IGNORE_KEY, false)) return;
    try {
      // Uma falha aqui não pode atrapalhar a leitura
      api.registerVisit(getVisitorId(), pathname).catch(() => {});
    } catch {
      // crypto.randomUUID não existe em navegadores antigos: o acesso só não é contado
    }
  }, [pathname]);
}
