import { useCallback, useEffect, useState } from "react";
import { FaTrash } from "react-icons/fa";
import type { Feedback, FeedbackPage } from "@/types";
import type { ConfirmOptions } from "@/components/common/ConfirmDialog";
import { api } from "@/services/api";
import { formatDateTime } from "@/utils/date";

interface FeedbackListProps {
  token: string;
  onError: (error: unknown, fallback: string) => void;
  onConfirm: (options: ConfirmOptions) => void;
  onUnreadChange: (unread: number) => void;
}

const FILTERS = [
  { label: "Todos", onlyUnread: false },
  { label: "Não lidos", onlyUnread: true },
];

const BUTTON = "text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer";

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
    <div className="max-w-4xl mx-auto space-y-6">
      <div role="group" aria-label="Filtro" className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <button
            key={filter.label}
            onClick={() => changeFilter(filter.onlyUnread)}
            aria-pressed={filter.onlyUnread === onlyUnread}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors cursor-pointer ${
              filter.onlyUnread === onlyUnread
                ? "bg-blue-600 text-white"
                : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {!data ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <p className="italic">{isLoading ? "Carregando feedbacks..." : "Não foi possível carregar os feedbacks."}</p>
          {!isLoading && <button onClick={reload} className={`${BUTTON} mt-3 underline`}>Tentar de novo</button>}
        </div>
      ) : data.items.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400 italic text-center py-8">
          {onlyUnread ? "Nenhum feedback para ler." : "Nenhum feedback recebido ainda. Mensagens anteriores a esta aba estão só no seu e-mail."}
        </p>
      ) : (
        <ul aria-busy={isLoading} className={`space-y-4 transition-opacity ${isLoading ? "opacity-50" : ""}`}>
          {data.items.map((feedback) => (
            <li
              key={feedback.id}
              className={`bg-white dark:bg-gray-900 p-6 rounded-lg shadow-sm border border-l-4 border-gray-200 dark:border-gray-800 ${
                feedback.read_at ? "" : "border-l-blue-600 dark:border-l-sky-blue"
              }`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className={`wrap-anywhere text-gray-900 dark:text-white ${feedback.read_at ? "font-medium" : "font-bold"}`}>
                  {feedback.name}
                  {!feedback.read_at && <span className="ml-2 text-xs font-bold text-blue-600 dark:text-sky-400">Não lido</span>}
                </h2>
                <time dateTime={feedback.created_at} className="text-sm text-gray-500 dark:text-gray-400">
                  {formatDateTime(feedback.created_at)}
                </time>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 wrap-anywhere">{feedback.email || "E-mail não informado"}</p>
              <p className="mt-3 text-gray-800 dark:text-gray-200 whitespace-pre-wrap wrap-anywhere">{feedback.message}</p>
              {feedback.email_status !== "sent" && (
                <p className="mt-3 text-sm text-amber-700 dark:text-amber-400">
                  {feedback.email_status === "failed"
                    ? "O aviso por e-mail falhou: esta mensagem está só aqui."
                    : "O aviso por e-mail não foi enviado: esta mensagem está só aqui."}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-5 mt-4">
                {feedback.email && <a href={replyLink(feedback)} className={BUTTON}>Responder</a>}
                <button onClick={() => toggleRead(feedback)} className={BUTTON}>
                  {feedback.read_at ? "Marcar como não lido" : "Marcar como lido"}
                </button>
                <button
                  onClick={() => confirmDelete(feedback)}
                  className="ml-auto text-red-400 hover:text-red-600 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-gray-700 p-2 rounded-full transition-colors cursor-pointer"
                  title="Excluir feedback"
                  aria-label={`Excluir o feedback de ${feedback.name}`}
                >
                  <FaTrash />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {data && data.pages > 1 && (
        <nav aria-label="Páginas de feedbacks" className="flex items-center justify-center gap-6">
          <button onClick={() => changePage(page - 1)} disabled={page <= 1 || isLoading} className={BUTTON}>Anterior</button>
          <span className="text-sm text-gray-500 dark:text-gray-400 tabular-nums">Página {data.page} de {data.pages}</span>
          <button onClick={() => changePage(page + 1)} disabled={page >= data.pages || isLoading} className={BUTTON}>Próxima</button>
        </nav>
      )}
    </div>
  );
}
