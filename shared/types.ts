/** API contract shared by the Worker (worker/) and the React client (src/). */

/** Allergen keys in display order: the 14 of mandatory declaration in the EU, plus mushrooms. */
export const ALLERGENS = [
  "gluten",
  "crustaceans",
  "eggs",
  "fish",
  "peanuts",
  "soy",
  "milk",
  "nuts",
  "celery",
  "mustard",
  "sesame",
  "sulphites",
  "molluscs",
  "lupins",
  "mushrooms",
] as const;

export type Allergen = (typeof ALLERGENS)[number];

export interface Dish {
  id: number;
  sectionId: number;
  name: string;
  description: string | null;
  /** In euros; stored as integer cents. */
  price: number;
  /** From 0 (not spicy) to MAX_SPICINESS. */
  spiciness: number;
  active: boolean;
  isNew: boolean;
  /** In ALLERGENS order. */
  allergens: Allergen[];
}

export const MAX_SPICINESS = 3;

export interface Section {
  id: number;
  title: string;
  titleJa: string | null;
  dishes: Dish[];
}

export interface Menu {
  sections: Section[];
}

export interface SectionInput {
  title: string;
  /** Optional; omitted, null or blank clears it. */
  titleJa?: string | null;
}

/** Body of PUT /api/section/order: every section id, in the new order. */
export interface SectionOrderInput {
  sectionIds: number[];
}

/** Body of PUT /api/dish/order: every dish of the section, in the new order. */
export interface DishOrderInput {
  sectionId: number;
  dishIds: number[];
}

export interface DishInput {
  name: string;
  description?: string | null;
  price: number;
  /** Integer from 0 to MAX_SPICINESS. Defaults to 0 when omitted. */
  spiciness?: number;
  /** When omitted: a new dish is active, and an update leaves the state unchanged. */
  active?: boolean;
  /** When omitted: a new dish is not marked, and an update leaves the mark unchanged. */
  isNew?: boolean;
  /** When omitted: a new dish has none, and an update leaves them unchanged. */
  allergens?: Allergen[];
}

export interface NewDishInput extends DishInput {
  sectionId: number;
}

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "SECTION_EXISTS"
  | "DISH_EXISTS"
  | "ORDER_CONFLICT"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "FORBIDDEN_ORIGIN"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "AUTH_NOT_CONFIGURED";

export interface ApiError {
  error: ApiErrorCode;
  /** User-facing text in Spanish. */
  message: string;
}
