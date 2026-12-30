import { useCallback, useEffect, useState } from "react";
import { FiTrash2 } from "react-icons/fi";
import type { Feedback, FeedbackPage } from "@/types";
import type { ConfirmOptions } from "@/components/common/ConfirmDialog";
import SegmentedControl from "@/components/common/SegmentedControl";
import { api } from "@/services/api";
import { formatDateTime } from "@/utils/date";

interface FeedbackListProps {
  token: string;
  onError: (error: unknown, fallback: string) => void;
  onConfirm: (options: ConfirmOptions) => void;
  onUnreadChange: (unread: number) => void;
}

const FILTERS = [
  { label: "Todos", value: false },
  { label: "Não lidos", value: true },
];

const replyLink = (feedback: Feedback) =>
  `mailto:${encodeURIComponent(feedback.email)}?subject=${encodeURIComponent("Seu feedback no BS Notes")}`;

export default function FeedbackList({ token, onError, onConfirm, onUnreadChange }: FeedbackListProps) {
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<FeedbackPage | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [reloads, setReloads] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api.getFeedbacks(token, page, onlyUnread)
      .then((result) => {
        if (cancelled) return;
        onUnreadChange(result.unread);
        // Excluir ou ler o último item de uma página a deixa vazia
        if (result.items.length === 0 && page > 1) return setPage(Math.max(1, result.pages));
        setData(result);
        setIsLoading(false);
      })
      .catch((error) => {
        if (cancelled) return;
        setData(null);
        setIsLoading(false);
        onError(error, "Erro ao carregar os feedbacks.");
      });
    return () => {
      cancelled = true;
    };
  }, [token, page, onlyUnread, reloads, onError, onUnreadChange]);

  const reload = useCallback(() => {
    setIsLoading(true);
    setReloads((count) => count + 1);
  }, []);

  const changeFilter = (value: boolean) => {
    if (value === onlyUnread) return;
    setIsLoading(true);
    setPage(1);
    setOnlyUnread(value);
  };

  const changePage = (value: number) => {
    setIsLoading(true);
    setPage(value);
  };

  const toggleRead = async (feedback: Feedback) => {
    try {
      await api.setFeedbackRead(feedback.id, !feedback.read_at, token);
      reload();
    } catch (error) {
      onError(error, "Erro ao atualizar o feedback.");
    }
  };

  const confirmDelete = (feedback: Feedback) => onConfirm({
    title: "Excluir este feedback?",
    message: `A mensagem de ${feedback.name} será apagada e não poderá ser recuperada.`,
    confirmLabel: "Excluir",
    onConfirm: async () => {
      try {
        await api.deleteFeedback(feedback.id, token);
        reload();
      } catch (error) {
        onError(error, "Erro ao excluir o feedback.");
      }
    },
  });

  return (
    <div>
      <SegmentedControl label="Filtro" options={FILTERS} value={onlyUnread} onChange={changeFilter} />

      {!data ? (
        <div className="py-12 text-center text-muted">
          <p>{isLoading ? "Carregando feedbacks..." : "Não foi possível carregar os feedbacks."}</p>
          {!isLoading && <button type="button" onClick={reload} className="btn mt-4">Tentar de novo</button>}
        </div>
      ) : data.items.length === 0 ? (
        <p className="py-12 text-center text-muted">
          {onlyUnread ? "Nenhum feedback para ler." : "Nenhum feedback recebido ainda. Mensagens anteriores a esta aba estão só no seu e-mail."}
        </p>
      ) : (
        <ul aria-busy={isLoading} className={`mt-4 transition-opacity duration-150 ${isLoading ? "opacity-50" : ""}`}>
          {data.items.map((feedback) => (
            <li key={feedback.id} className="border-t border-line py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className={`wrap-anywhere ${feedback.read_at ? "font-medium" : "font-bold"}`}>
                  {feedback.name}
                  {!feedback.read_at && (
                    <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 font-sans text-xs font-semibold whitespace-nowrap text-accent">Não lido</span>
                  )}
                </h2>
                <time dateTime={feedback.created_at} className="text-sm text-muted tabular-nums">{formatDateTime(feedback.created_at)}</time>
              </div>
              <p className="text-sm text-muted wrap-anywhere">{feedback.email || "E-mail não informado"}</p>
              <p className="mt-3 max-w-3xl leading-relaxed whitespace-pre-wrap text-prose wrap-anywhere">{feedback.message}</p>
              {feedback.email_status !== "sent" && (
                <p className="mt-3 text-sm text-amber-700 dark:text-amber-400">
                  {feedback.email_status === "failed"
                    ? "O aviso por e-mail falhou: esta mensagem está só aqui."
                    : "O aviso por e-mail não foi enviado: esta mensagem está só aqui."}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {feedback.email && <a href={replyLink(feedback)} className="btn">Responder</a>}
                <button type="button" onClick={() => toggleRead(feedback)} className="btn">
                  {feedback.read_at ? "Marcar como não lido" : "Marcar como lido"}
                </button>
                <button
                  type="button"
                  onClick={() => confirmDelete(feedback)}
                  className="icon-btn ml-auto hover:text-danger"
                  title="Excluir feedback"
                  aria-label={`Excluir o feedback de ${feedback.name}`}
                >
                  <FiTrash2 aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {data && data.pages > 1 && (
        <nav aria-label="Páginas de feedbacks" className="mt-4 flex items-center justify-center gap-4">
          <button type="button" onClick={() => changePage(page - 1)} disabled={page <= 1 || isLoading} className="btn">Anterior</button>
          <span className="text-sm text-muted tabular-nums">Página {data.page} de {data.pages}</span>
          <button type="button" onClick={() => changePage(page + 1)} disabled={page >= data.pages || isLoading} className="btn">Próxima</button>
        </nav>
      )}
    </div>
  );
}
