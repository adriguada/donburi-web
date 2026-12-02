import { ALLERGENS, type Allergen } from "../../shared/types";
import { ALLERGEN_NAMES } from "../allergens";
import { AllergenIcon } from "./AllergenIcon";

interface Props {
  selected: Allergen[];
  onToggle: (allergen: Allergen) => void;
}

/** Every allergen as a toggle button with its symbol and name. */
export function AllergenOptions({ selected, onToggle }: Props) {
  return (
    <ul className="allergen-options" data-testid="allergen-options">
      {ALLERGENS.map((allergen) => (
        <li key={allergen}>
          <button
            type="button"
            aria-pressed={selected.includes(allergen)}
            data-testid={`allergen-${allergen}`}
            onClick={() => onToggle(allergen)}
          >
            <AllergenIcon allergen={allergen} />
            {ALLERGEN_NAMES[allergen]}
          </button>
        </li>
      ))}
    </ul>
  );
}
