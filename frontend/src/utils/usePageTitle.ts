import { useEffect } from "react";

export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | BS Notes` : "BS Notes";
  }, [title]);
}
