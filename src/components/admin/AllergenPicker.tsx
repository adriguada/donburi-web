import { useId, useState } from "react";
import type { Allergen } from "../../../shared/types";
import { toggleAllergen } from "../../allergens";
import { AllergenList } from "../AllergenList";
import { AllergenOptions } from "../AllergenOptions";

interface Props {
  /** None while adding a new dish. */
  dishName?: string;
  allergens: Allergen[];
  onChange: (allergens: Allergen[]) => void;
}

/**
 * The chosen allergens and the "Añadir alérgenos" button with its drop-down
 * list: pressing an allergen adds it, and pressing it again removes it (AD1.1.2.2.7).
 */
export function AllergenPicker({ dishName, allergens, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const listId = useId();

  return (
    <div className="allergen-picker">
      <AllergenList allergens={allergens} />
      <button
        type="button"
        className="allergen-picker-button"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={dishName ? `Añadir alérgenos al plato ${dishName}` : "Añadir alérgenos al plato"}
        data-testid="add-allergens"
        onClick={() => setOpen(!open)}
      >
        <span aria-hidden="true">+</span> Añadir alérgenos
      </button>
      <div id={listId} className="allergen-picker-panel" hidden={!open}>
        <AllergenOptions
          selected={allergens}
          onToggle={(allergen) => onChange(toggleAllergen(allergens, allergen))}
        />
      </div>
    </div>
  );
}
