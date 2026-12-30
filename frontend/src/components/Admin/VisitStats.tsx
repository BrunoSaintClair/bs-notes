import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { VisitStats as Stats } from "@/types";
import DailyVisitsChart from "@/components/Admin/DailyVisitsChart";
import { api } from "@/services/api";
import { formatDate } from "@/utils/date";

interface VisitStatsProps {
  token: string;
  onError: (error: unknown, fallback: string) => void;
}

const PERIODS = [
  { label: "Hoje", days: 1 },
  { label: "7 dias", days: 7 },
  { label: "30 dias", days: 30 },
  { label: "Tudo", days: null },
];

const format = (n: number) => n.toLocaleString("pt-BR");

const CARD = "bg-white dark:bg-gray-900 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-800";

export default function VisitStats({ token, onError }: VisitStatsProps) {
  const [days, setDays] = useState<number | null>(30);
  const [stats, setStats] = useState<Stats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api.getVisitStats(token, days)
      .then((data) => !cancelled && setStats(data))
      .catch((error) => {
        if (cancelled) return;
        // Os números de outro período não podem ficar na tela como se fossem deste
        setStats(null);
        onError(error, "Erro ao carregar os acessos.");
      })
      .finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [token, days, onError]);

  const selectPeriod = (value: number | null) => {
    if (value === days) return;
    setIsLoading(true);
    setDays(value);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div role="group" aria-label="Período" className="flex flex-wrap gap-2">
        {PERIODS.map((period) => (
          <button
            key={period.label}
            onClick={() => selectPeriod(period.days)}
            aria-pressed={period.days === days}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors cursor-pointer ${
              period.days === days
                ? "bg-blue-600 text-white"
                : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
            }`}
          >
            {period.label}
          </button>
        ))}
      </div>

      {!stats ? (
        <p className="text-gray-500 dark:text-gray-400 italic text-center py-8">
          {isLoading ? "Carregando acessos..." : "Não foi possível carregar os acessos."}
        </p>
      ) : (
        <div aria-busy={isLoading} className={`space-y-6 transition-opacity ${isLoading ? "opacity-50" : ""}`}>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {stats.since
              ? `Os acessos só começaram a ser contados em ${formatDate(stats.since)}. Visitas anteriores a essa data não aparecem aqui.`
              : "Nenhum acesso registrado ainda. A contagem começa agora: visitas anteriores não aparecem aqui."}
          </p>

          <dl className="grid grid-cols-2 gap-4">
            <div className={CARD}>
              <dt className="text-sm text-gray-500 dark:text-gray-400">Pessoas no site</dt>
              <dd className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{format(stats.visitors)}</dd>
            </div>
            <div className={CARD}>
              <dt className="text-sm text-gray-500 dark:text-gray-400">Páginas abertas</dt>
              <dd className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{format(stats.views)}</dd>
            </div>
          </dl>

          {days !== 1 && stats.days.length > 1 && (
            <div className={CARD}>
              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Pessoas por dia</h2>
              {days === null && stats.days.length === 90 && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Últimos 90 dias</p>
              )}
              <DailyVisitsChart days={stats.days} />
            </div>
          )}

          <div className={CARD}>
            <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-gray-100">Por artigo</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-800">
                  <th scope="col" className="py-2 text-left font-medium">Artigo</th>
                  <th scope="col" className="py-2 pl-4 text-right font-medium">Pessoas</th>
                  <th scope="col" className="py-2 pl-4 text-right font-medium">Aberturas</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {stats.posts.map((post) => (
                  <tr key={post.id} className="border-b last:border-0 border-gray-100 dark:border-gray-800">
                    <td className="py-3">
                      <Link to={`/post/${post.slug}`} className="text-gray-900 dark:text-gray-100 hover:text-sky-blue dark:hover:text-sky-blue transition-colors">
                        {post.title}
                      </Link>
                    </td>
                    <td className="py-3 pl-4 text-right font-bold text-gray-900 dark:text-white">{format(post.visitors)}</td>
                    <td className="py-3 pl-4 text-right text-gray-500 dark:text-gray-400">{format(post.views)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            Cada navegador conta como uma pessoa. Robôs e navegadores em que você já entrou como admin ficam de fora.
          </p>
        </div>
      )}
    </div>
  );
}
