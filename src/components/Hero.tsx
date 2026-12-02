import type { MouseEvent } from "react";
import lettersUrl from "../assets/letras-japonesas.webp";
import illustrationUrl from "../assets/pulpo-y-cuenco.webp";
import { ChevronDownIcon } from "./icons";

export const MENU_ANCHOR = "carta";

function scrollToMenu(event: MouseEvent<HTMLAnchorElement>) {
  const menu = document.getElementById(MENU_ANCHOR);
  if (!menu) return; // Fall back to the plain anchor link.
  event.preventDefault();
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  menu.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
}

export function Hero() {
  return (
    <section className="hero" data-testid="hero" aria-label="Bienvenida">
      <div className="hero-art">
        <div className="hero-image">
          <img src={illustrationUrl} alt="Pulpo comiendo ramen de un gran cuenco con palillos" />
        </div>
        <img
          className="hero-letters"
          src={lettersUrl}
          alt="ドンブリラーメンバー (Donburi Ramen Bar)"
          lang="ja"
          data-testid="hero-letters"
        />
      </div>
      <a className="hero-scroll" href={`#${MENU_ANCHOR}`} onClick={scrollToMenu} data-testid="scroll-to-menu">
        <span className="hero-scroll-label">Carta</span>
        <span className="hero-scroll-arrow">
          <ChevronDownIcon />
        </span>
      </a>
    </section>
  );
}
