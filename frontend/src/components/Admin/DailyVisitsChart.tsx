import { useState } from "react";
import type { DayVisits } from "@/types";
import { formatDate } from "@/utils/date";

const shortDate = (day: string) => formatDate(day).slice(0, 5);
const plural = (count: number, one: string, many: string) => `${count.toLocaleString("pt-BR")} ${count === 1 ? one : many}`;

export default function DailyVisitsChart({ days }: { days: DayVisits[] }) {
  const [selected, setSelected] = useState<DayVisits | null>(null);
  const highest = Math.max(1, ...days.map((day) => day.visitors));
  const gap = days.length > 45 ? "gap-px" : "gap-0.5";

  return (
    <div>
      <p className="text-sm text-gray-600 dark:text-gray-300 mt-2 mb-3 min-h-5 tabular-nums" aria-hidden="true">
        {selected
          ? `${formatDate(selected.day)}: ${plural(selected.visitors, "pessoa", "pessoas")}, ${plural(selected.views, "página aberta", "páginas abertas")}`
          : `Maior dia: ${plural(Math.max(...days.map((day) => day.visitors)), "pessoa", "pessoas")}`}
      </p>

      <div
        aria-hidden="true"
        onPointerLeave={() => setSelected(null)}
        className={`flex items-stretch ${gap} h-36 border-b border-gray-300 dark:border-gray-700`}
      >
        {days.map((day) => (
          <div
            key={day.day}
            onPointerEnter={() => setSelected(day)}
            onPointerDown={() => setSelected(day)}
            className="flex-1 min-w-0 flex items-end"
          >
            <div
              style={{ height: `${(day.visitors / highest) * 100}%` }}
              className={`w-full max-w-6 mx-auto rounded-t transition-colors ${
                selected?.day === day.day ? "bg-blue-800 dark:bg-sky-300" : "bg-blue-600 dark:bg-sky-500"
              } ${day.visitors > 0 ? "min-h-0.5" : ""}`}
            />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1 tabular-nums">
        <span>{shortDate(days[0].day)}</span>
        <span>{shortDate(days[days.length - 1].day)}</span>
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-gray-600 dark:text-gray-300">Ver os números de cada dia</summary>
        <div className="max-h-64 overflow-y-auto mt-2 custom-scrollbar">
          <table className="w-full tabular-nums">
            <thead>
              <tr className="text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-800">
                <th scope="col" className="py-2 text-left font-medium">Dia</th>
                <th scope="col" className="py-2 pl-4 text-right font-medium">Pessoas</th>
                <th scope="col" className="py-2 px-4 text-right font-medium">Aberturas</th>
              </tr>
            </thead>
            <tbody>
              {[...days].reverse().map((day) => (
                <tr key={day.day} className="border-b last:border-0 border-gray-100 dark:border-gray-800 text-gray-900 dark:text-gray-100">
                  <td className="py-1.5">{formatDate(day.day)}</td>
                  <td className="py-1.5 pl-4 text-right">{day.visitors.toLocaleString("pt-BR")}</td>
                  <td className="py-1.5 px-4 text-right">{day.views.toLocaleString("pt-BR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
