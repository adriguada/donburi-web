import { ALLERGENS, type Allergen, type Menu } from "../shared/types";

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

/**
 * The menu without the dishes that contain any of the given allergens, nor the
 * sections left without dishes by that (CL1.7). Sections that were already
 * empty are kept (CL1.2.5).
 */
export function withoutAllergens(menu: Menu, allergens: Allergen[]): Menu {
  return {
    sections: menu.sections
      .map((section) => ({
        ...section,
        dishes: section.dishes.filter((dish) => !dish.allergens.some((allergen) => allergens.includes(allergen))),
      }))
      .filter((section, index) => section.dishes.length > 0 || menu.sections[index].dishes.length === 0),
  };
}
