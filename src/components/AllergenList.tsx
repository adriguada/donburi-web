import type { Allergen } from "../../shared/types";
import { AllergenIcon } from "./AllergenIcon";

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
