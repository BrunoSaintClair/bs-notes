import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { VisitStats as Stats } from "@/types";
import DailyVisitsChart from "@/components/Admin/DailyVisitsChart";
import { api } from "@/services/api";
import SegmentedControl from "@/components/common/SegmentedControl";
import { formatDate } from "@/utils/date";

interface VisitStatsProps {
  token: string;
  onError: (error: unknown, fallback: string) => void;
}

const PERIODS = [
  { label: "Hoje", value: 1 },
  { label: "7 dias", value: 7 },
  { label: "30 dias", value: 30 },
  { label: "Tudo", value: null },
];

const format = (n: number) => n.toLocaleString("pt-BR");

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
    <div>
      <SegmentedControl label="Período" options={PERIODS} value={days} onChange={selectPeriod} />

      {!stats ? (
        <p className="py-12 text-center text-muted">
          {isLoading ? "Carregando acessos..." : "Não foi possível carregar os acessos."}
        </p>
      ) : (
        <div aria-busy={isLoading} className={`transition-opacity duration-150 ${isLoading ? "opacity-50" : ""}`}>
          <dl className="my-7 flex gap-12">
            <div>
              <dt className="text-sm text-muted">Pessoas no site</dt>
              <dd className="text-4xl font-bold tracking-tight tabular-nums">{format(stats.visitors)}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Páginas abertas</dt>
              <dd className="text-4xl font-bold tracking-tight tabular-nums">{format(stats.views)}</dd>
            </div>
          </dl>

          {days !== 1 && stats.days.length > 1 && (
            <section className="mb-8">
              <h2 className="text-lg font-bold">Pessoas por dia</h2>
              {days === null && stats.days.length === 90 && <p className="text-sm text-muted">Últimos 90 dias</p>}
              <DailyVisitsChart days={stats.days} />
            </section>
          )}

          <table className="w-full text-[0.9375rem]">
            <thead>
              <tr className="text-sm text-muted">
                <th scope="col" className="py-2 text-left font-medium">Artigo</th>
                <th scope="col" className="py-2 pl-4 text-right font-medium">Pessoas</th>
                <th scope="col" className="py-2 pl-4 text-right font-medium">Aberturas</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {stats.posts.map((post) => (
                <tr key={post.id} className="border-t border-line">
                  <td className="py-3">
                    <Link to={`/post/${post.slug}`} className="font-medium transition-colors duration-150 hover:text-accent">{post.title}</Link>
                  </td>
                  <td className="py-3 pl-4 text-right font-semibold">{format(post.visitors)}</td>
                  <td className="py-3 pl-4 text-right text-muted">{format(post.views)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <p className="mt-5 max-w-2xl text-[0.8125rem] leading-relaxed text-muted">
            {stats.since
              ? `Os acessos só começaram a ser contados em ${formatDate(stats.since)}. Visitas anteriores a essa data não aparecem aqui. `
              : "Nenhum acesso registrado ainda. A contagem começa agora: visitas anteriores não aparecem aqui. "}
            Cada navegador conta como uma pessoa. Robôs e navegadores em que você já entrou como admin ficam de fora.
          </p>
        </div>
      )}
    </div>
  );
}
