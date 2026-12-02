import { ALLERGENS, type Allergen } from "../shared/types";

/** Spanish names of the allergens, as shown on the menu and in the admin panel. */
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
};

/** Adds the allergen to the list (kept in ALLERGENS order), or removes it if it was already there. */
export function toggleAllergen(list: Allergen[], allergen: Allergen): Allergen[] {
  return ALLERGENS.filter((other) => list.includes(other) !== (other === allergen));
}
