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
    <main className="page-enter flex flex-1 flex-col items-center justify-center px-4 py-20 text-center">
      <h1 className="page-title">{title}</h1>
      <p className="mt-3 mb-6 text-muted">{message}</p>
      <Link to="/" className="btn btn-primary">Ver todos os artigos</Link>
    </main>
  );
}
