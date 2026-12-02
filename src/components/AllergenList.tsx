import type { Allergen } from "../../shared/types";
import { AllergenIcon } from "./AllergenIcon";

/** Symbols of a dish's allergens, shown under the dish (CL1.2.10, AD1.1.2.2.7). */
export function AllergenList({ allergens }: { allergens: Allergen[] }) {
  if (allergens.length === 0) return null;
  return (
    <ul className="allergen-list" aria-label="Alérgenos" data-testid="dish-allergens">
      {allergens.map((allergen) => (
        <li key={allergen}>
          <AllergenIcon allergen={allergen} labelled />
        </li>
      ))}
    </ul>
  );
}
