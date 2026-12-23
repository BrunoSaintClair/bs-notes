import { useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const storageKey = (key: string) => `scroll:${key}`;

/** Abre páginas novas no topo e devolve a posição anterior ao usar "voltar". */
export default function ScrollManager() {
  const { key } = useLocation();
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    window.history.scrollRestoration = "manual";
    let frame = 0;

    if (navigationType === "PUSH") {
      window.scrollTo(0, 0);
    } else if (navigationType === "POP") {
      const target = Number(sessionStorage.getItem(storageKey(key)) ?? 0);
      const deadline = Date.now() + 1500;
      // O conteúdo pode ainda estar carregando: espera a página ter altura suficiente
      const restore = () => {
        const reachable = document.documentElement.scrollHeight - window.innerHeight >= target;
        if (reachable) window.scrollTo(0, target);
        else if (Date.now() < deadline) frame = requestAnimationFrame(restore);
      };
      if (target > 0) restore();
    }

    const save = () => sessionStorage.setItem(storageKey(key), String(Math.round(window.scrollY)));
    window.addEventListener("scroll", save, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", save);
    };
  }, [key, navigationType]);

  return null;
}
