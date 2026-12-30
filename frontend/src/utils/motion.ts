/** Rolagem suave, ou imediata para quem pediu menos movimento ao sistema. */
export const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
