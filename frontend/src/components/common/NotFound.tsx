import { Link } from "react-router-dom";
import { usePageTitle } from "@/utils/usePageTitle";

interface NotFoundProps {
  title?: string;
  message?: string;
}

export default function NotFound({
  title = "Página não encontrada",
  message = "O endereço pode ter mudado ou nunca ter existido.",
}: NotFoundProps) {
  usePageTitle(title);

  return (
    <main className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-3 animate-fade-in">
      <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white font-heading">{title}</h1>
      <p className="text-sm text-gray-500 dark:text-gray-400">{message}</p>
      <Link to="/" className="mt-3 text-sky-blue hover:text-sky-blue/80 text-sm font-medium transition-colors">
        ← Ver todos os artigos
      </Link>
    </main>
  );
}
