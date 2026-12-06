import type { ReactNode } from "react";
import type { Allergen } from "../../shared/types";
import { ALLERGEN_NAMES } from "../allergens";

const HEXAGON = "M0-6.5 5.6-3.2v6.5L0 6.5-5.6 3.2v-6.5z";
const SEED = "M0-4.4c2.4 1.8 2.8 5.2 0 7.6-2.8-2.4-2.4-5.8 0-7.6z";

/** Line drawing of each allergen on a 48×48 grid, enclosed in a circle by AllergenIcon. */
const DRAWINGS: Record<Allergen, ReactNode> = {
  gluten: (
    <g transform="rotate(35 24 24)">
      <path d="M24 39V17M24 17c-3-2.5-3-5.5 0-8.5 3 3 3 6 0 8.5z" />
      {[23, 29.5, 36].map((y) => (
        <path key={y} d={`M24 ${y}c-5 .3-7.5-2.3-7.5-6.5 4.5 0 7.5 2 7.5 6.5zM24 ${y}c5 .3 7.5-2.3 7.5-6.5-4.5 0-7.5 2-7.5 6.5z`} />
      ))}
    </g>
  ),
  crustaceans: (
    <>
      <path d="M11 19c5-4 11-5 16-5a10.5 10.5 0 0 1 0 21h-4v-7h4a3.5 3.5 0 0 0 0-7c-6 1-12 1-16-2z" />
      <path d="M23 31.5l-7-3 2 4-2 4 7-1.5M27 14v7M36.5 20l-6 2.7M36 30l-6-3.2M13 15c2-3 6-5 11-5M17 22l-2 4M22 22l-1 4" />
      <circle cx="18.5" cy="18" r=".8" fill="currentColor" />
    </>
  ),
  eggs: (
    <>
      <path d="M24 10.5c5.5 0 10 8.5 10 15a10 10 0 0 1-20 0c0-6.5 4.5-15 10-15z" />
      <path d="M29.5 26a5.5 5.5 0 0 1-4.5 5" />
    </>
  ),
  fish: (
    <>
      <path d="M9 24c5-8 16-9.5 23-1.5l7-5.5c-1.5 5-1.5 9 0 14l-7-5.5C25 33.5 14 32 9 24z" />
      <path d="M19.5 18.5c2.5 3.5 2.5 7.5 0 11M25 22.5l3 1.5-3 1.5" />
      <circle cx="14.5" cy="22.5" r=".9" fill="currentColor" />
    </>
  ),
  peanuts: (
    <g transform="rotate(42 24 24)">
      <path d="M24 8.5c5 0 8 3.7 7.5 8-.3 3-2 4-2 6.5s3 4 3 8.5c0 5-3.7 8.5-8.5 8.5s-8.5-3.5-8.5-8.5c0-4.5 3-6 3-8.5s-1.7-3.5-2-6.5c-.5-4.3 2.5-8 7.5-8z" />
      <path d="M21 14v2.5M27 15v2.5M24 20v3M21 28v3M27 28v3M24 33v2.5" />
    </g>
  ),
  soy: (
    <g transform="rotate(42 24 24)">
      <path d="M24 7.5c1 3 6.5 4 6.5 9 0 2-.8 2.5-.8 4s1.3 2.2 1.3 4.5-1.3 3-1.3 4.5.8 2 .8 4c0 4-4.5 5-6.5 7-2-2-6.5-3-6.5-7 0-2 .8-2.5.8-4S17 27.3 17 25s1.3-3 1.3-4.5-.8-2-.8-4c0-5 5.5-6 6.5-9z" />
      <circle cx="24" cy="16.8" r="3" />
      <circle cx="24" cy="25" r="3" />
      <circle cx="24" cy="33" r="3" />
    </g>
  ),
  milk: (
    <>
      <path d="M15.5 36.5V20l3.5-6h10l3.5 6v16.5zM15.5 20h17M19 14v-4h10v4" />
      <path d="M15.5 28.5c3-2.5 5.7 2 8.5 0s5.5 2 8.5 0" />
    </>
  ),
  nuts: (
    <g transform="rotate(30 24 24)">
      <path d="M24 10.5c6.5 1 10.5 7 10.5 14S30 37.5 24 37.5s-10.5-6-10.5-13 4-13 10.5-14z" />
      <path d="M24 10.5c-3 4.5 3 9 0 13.5s3 9 0 13.5M19 18c-2 1-2 4 0 5M18.5 28c1.5 0 2.5 1.5 2 3.5M29.5 17c1.5 1.5 1.5 3.5 0 5M30 27.5c-2 .5-2.5 2.5-1.5 4" />
    </g>
  ),
  celery: (
    <g transform="rotate(40 24 24)">
      <path d="M18.5 39l-1-18h13l-1 18c-3 1.5-8 1.5-11 0zM22 39l-.5-18M26 39l.5-18" />
      <path d="M17.5 21c-4-2-4.5-6-2-8.5 3 .5 4.5 3 4.5 5 0-4 1.5-7 4-9 2.5 2 4 5 4 9 0-2 1.5-4.5 4.5-5 2.5 2.5 2 6.5-2 8.5" />
    </g>
  ),
  mustard: (
    <>
      <g transform="rotate(42 27 20)">
        <path d="M21 8.5h12V24H21zM21 13h12M21 24l3 4.5h6l3-4.5M25.5 28.5l1.5 4.5 1.5-4.5" />
      </g>
      <path d="M17.5 30.5c-3 1.5-5.5 3-4.5 5s4-1.5 6 0 4.5 2 8 .5" />
    </>
  ),
  sesame: (
    <>
      {[
        [16, 17, -35],
        [26, 13.5, 20],
        [34, 20, 60],
        [23, 24, -10],
        [14.5, 28, 40],
        [32, 30, -30],
        [23, 35, 75],
      ].map(([x, y, angle]) => (
        <path key={`${x}-${y}`} d={SEED} transform={`translate(${x} ${y}) rotate(${angle})`} />
      ))}
    </>
  ),
  sulphites: (
    <>
      <path d="M19 10h-5v8h5M14 14h4M22 14h4M29 10l5 8M34 10l-5 8" />
      <path d={HEXAGON} transform="translate(18.4 28.5)" />
      <path d={HEXAGON} transform="translate(29.6 28.5)" />
      <path d="M18.4 35v3M29.6 35v3M12.8 31.7l-2.5 1.5M35.2 31.7l2.5 1.5" />
    </>
  ),
  molluscs: (
    <>
      <path d="M20 33.5c-5-3-9.5-8-9.5-13 1-3 3.5-4 5.5-3.5 1-3.5 3.5-5 5.5-4 1-1.5 4-1.5 5 0 2-1 4.5.5 5.5 4 2-.5 4.5.5 5.5 3.5 0 5-4.5 10-9.5 13z" />
      <path d="M20 33.5l-3.5 4h15l-3.5-4M22 33.5l-6-16.5M23 33.5l-1.5-20M25 33.5l1.5-20M26 33.5l6-16.5" />
    </>
  ),
  lupins: (
    <>
      <circle cx="17" cy="19" r="6" />
      <circle cx="31" cy="20.5" r="6" />
      <circle cx="23" cy="32" r="6" />
      <path d="M15 17.5a2.5 2.5 0 0 1 2.5-1.5M29 19a2.5 2.5 0 0 1 2.5-1.5M21 30.5a2.5 2.5 0 0 1 2.5-1.5" />
    </>
  ),
  mushrooms: (
    <>
      <path d="M10 25c0-8.5 6.3-14.5 14-14.5S38 16.5 38 25c-4 1.5-24 1.5-28 0z" />
      <path d="M19.5 26.2c-.3 4-1 7.5-1.5 10.3 4 1.3 8 1.3 12 0-.5-2.8-1.2-6.3-1.5-10.3" />
      <circle cx="18.5" cy="18.5" r="1.8" />
      <circle cx="27" cy="15.5" r="1.5" />
      <circle cx="31.5" cy="21" r="1.3" />
    </>
  ),
};

const COLORS: Record<Allergen, string> = {
  gluten: "#c08a1e",
  crustaceans: "#d96a50",
  eggs: "#b99a1c",
  fish: "#4a93c4",
  peanuts: "#b07c3c",
  soy: "#6f9f42",
  milk: "#6a94c4",
  nuts: "#98705a",
  celery: "#459a60",
  mustard: "#c98a0c",
  sesame: "#b98063",
  sulphites: "#906fc0",
  molluscs: "#d0688c",
  lupins: "#6f7dcc",
  mushrooms: "#3c9a8c",
};

/**
 * Symbol of an allergen (CL1.2.10). Decorative by default; with `labelled`, the
 * allergen's name is exposed as its accessible name and tooltip.
 */
export function AllergenIcon({ allergen, labelled = false }: { allergen: Allergen; labelled?: boolean }) {
  const name = ALLERGEN_NAMES[allergen];
  return (
    <svg
      className="allergen-icon"
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      style={{ color: COLORS[allergen] }}
      data-allergen={allergen}
      {...(labelled ? { role: "img", "aria-label": name } : { "aria-hidden": true })}
    >
      {labelled && <title>{name}</title>}
      <circle cx="24" cy="24" r="22.5" />
      {DRAWINGS[allergen]}
    </svg>
  );
}
