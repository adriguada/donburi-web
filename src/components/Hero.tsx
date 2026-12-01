import type { MouseEvent } from "react";
import lettersUrl from "../assets/letras-japonesas.webp";
import illustrationUrl from "../assets/pulpo-y-cuenco.webp";
import { ChevronDownIcon } from "./icons";

export const MENU_ANCHOR = "carta";

/** Smooth-scrolls to the menu (instant if the user prefers reduced motion). */
function scrollToMenu(event: MouseEvent<HTMLAnchorElement>) {
  const menu = document.getElementById(MENU_ANCHOR);
  if (!menu) return; // fall back to the plain #carta link
  event.preventDefault();
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  menu.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
}

/**
 * Opening screen of the menu: together with the header it fills the first
 * viewport. The octopus-and-bowl illustration is centred and as large as the
 * space between the header frame and the bouncing "Carta" chevron allows; the
 * Japanese lettering sits right next to it, as large as possible.
 */
export function Hero() {
  return (
    <section className="hero" data-testid="hero" aria-label="Bienvenida">
      {/* The octopus is centred; the vertical lettering ("Donburi ramen bar" in
          katakana) sits right next to it, on its right. Sizes come from CSS. */}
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
