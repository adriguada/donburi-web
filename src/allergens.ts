import { ALLERGENS, type Allergen } from "../shared/types";

export const ALLERGEN_NAMES: Record<Allergen, string> = {
  gluten: "Gluten",
  crustaceans: "Crustáceos",
  eggs: "Huevos",
  fish: "Pescado",
  peanuts: "Cacahuetes",
  soy: "Soja",
  milk: "Lácteos",
  nuts: "Frutos de cáscara",
  celery: "Apio",
  mustard: "Mostaza",
  sesame: "Sésamo",
  sulphites: "Sulfitos",
  molluscs: "Moluscos",
  lupins: "Altramuces",
  mushrooms: "Setas",
};

/** Returns the list with the allergen added, or removed if present. The result is in ALLERGENS order. */
export function toggleAllergen(list: Allergen[], allergen: Allergen): Allergen[] {
  return ALLERGENS.filter((other) => list.includes(other) !== (other === allergen));
}
