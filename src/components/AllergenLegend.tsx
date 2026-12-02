import { ALLERGENS } from "../../shared/types";
import { ALLERGEN_NAMES } from "../allergens";
import { AllergenIcon } from "./AllergenIcon";

/** Every allergen symbol with its meaning, at the end of the menu (CL1.6). */
export function AllergenLegend() {
  return (
    <section className="allergen-legend" aria-labelledby="allergen-legend-title" data-testid="allergen-legend">
      <h2 id="allergen-legend-title">Alérgenos</h2>
      <ul>
        {ALLERGENS.map((allergen) => (
          <li key={allergen}>
            <AllergenIcon allergen={allergen} />
            <span>{ALLERGEN_NAMES[allergen]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
