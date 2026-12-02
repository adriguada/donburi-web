import {
  ALLERGENS,
  MAX_SPICINESS,
  type Allergen,
  type DishInput,
  type DishOrderInput,
  type NewDishInput,
  type SectionInput,
  type SectionOrderInput,
} from "../shared/types";

export const MAX_TITLE_LENGTH = 100;
export const MAX_DESCRIPTION_LENGTH = 500;
/** Maximum price of a dish, in euros. */
export const MAX_PRICE = 100_000;

export type Parsed<T> = { ok: true; value: T } | { ok: false; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredText(value: unknown, field: string, max: number): Parsed<string> {
  if (typeof value !== "string" || value.trim() === "") {
    return { ok: false, message: `El campo "${field}" es obligatorio.` };
  }
  const text = value.trim();
  if (text.length > max) {
    return { ok: false, message: `El campo "${field}" no puede superar ${max} caracteres.` };
  }
  return { ok: true, value: text };
}

/** Optional text: undefined/null/blank → null; otherwise trimmed and length-checked. */
function optionalText(value: unknown, field: string, max: number): Parsed<string | null> {
  if (value === undefined || value === null) return { ok: true, value: null };
  if (typeof value !== "string") return { ok: false, message: `El campo "${field}" debe ser texto.` };
  const text = value.trim();
  if (text.length > max) {
    return { ok: false, message: `El campo "${field}" no puede superar ${max} caracteres.` };
  }
  return { ok: true, value: text || null };
}

export function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function parseSectionInput(body: unknown): Parsed<SectionInput> {
  if (!isRecord(body)) return { ok: false, message: "El cuerpo de la petición debe ser un objeto JSON." };
  const title = requiredText(body.title, "title", MAX_TITLE_LENGTH);
  if (!title.ok) return title;
  const titleJa = optionalText(body.titleJa, "titleJa", MAX_TITLE_LENGTH);
  if (!titleJa.ok) return titleJa;
  return { ok: true, value: { title: title.value, titleJa: titleJa.value } };
}

export function parseSectionOrder(body: unknown): Parsed<SectionOrderInput> {
  if (!isRecord(body) || !Array.isArray(body.sectionIds)) {
    return { ok: false, message: 'El campo "sectionIds" debe ser una lista de identificadores.' };
  }
  const ids = body.sectionIds;
  if (!ids.every((id): id is number => typeof id === "number" && Number.isSafeInteger(id) && id > 0)) {
    return { ok: false, message: 'El campo "sectionIds" solo puede contener identificadores válidos.' };
  }
  if (new Set(ids).size !== ids.length) {
    return { ok: false, message: 'El campo "sectionIds" no puede contener secciones repetidas.' };
  }
  return { ok: true, value: { sectionIds: ids } };
}

export function parseDishOrder(body: unknown): Parsed<DishOrderInput> {
  if (!isRecord(body)) return { ok: false, message: "El cuerpo de la petición debe ser un objeto JSON." };
  const sectionId = body.sectionId;
  if (typeof sectionId !== "number" || !Number.isSafeInteger(sectionId) || sectionId <= 0) {
    return { ok: false, message: 'El campo "sectionId" debe ser un identificador válido.' };
  }
  const ids = body.dishIds;
  if (!Array.isArray(ids)) {
    return { ok: false, message: 'El campo "dishIds" debe ser una lista de identificadores.' };
  }
  if (!ids.every((id): id is number => typeof id === "number" && Number.isSafeInteger(id) && id > 0)) {
    return { ok: false, message: 'El campo "dishIds" solo puede contener identificadores válidos.' };
  }
  if (new Set(ids).size !== ids.length) {
    return { ok: false, message: 'El campo "dishIds" no puede contener platos repetidos.' };
  }
  return { ok: true, value: { sectionId, dishIds: ids } };
}

function isAllergen(value: unknown): value is Allergen {
  return (ALLERGENS as readonly unknown[]).includes(value);
}

/**
 * Parses the body of a dish update request. Fields that keep their stored value
 * when omitted (active, isNew, allergens) are left undefined.
 */
export function parseDishInput(body: unknown): Parsed<DishInput> {
  if (!isRecord(body)) return { ok: false, message: "El cuerpo de la petición debe ser un objeto JSON." };

  const name = requiredText(body.name, "name", MAX_TITLE_LENGTH);
  if (!name.ok) return name;

  let description: string | null = null;
  if (body.description !== undefined && body.description !== null) {
    if (typeof body.description !== "string") {
      return { ok: false, message: 'El campo "description" debe ser texto.' };
    }
    description = body.description.trim() || null;
    if (description && description.length > MAX_DESCRIPTION_LENGTH) {
      return {
        ok: false,
        message: `El campo "description" no puede superar ${MAX_DESCRIPTION_LENGTH} caracteres.`,
      };
    }
  }

  const price = body.price;
  if (typeof price !== "number" || !Number.isFinite(price) || price < 0 || price > MAX_PRICE) {
    return { ok: false, message: `El campo "price" debe ser un número entre 0 y ${MAX_PRICE}.` };
  }

  const spiciness = body.spiciness ?? 0;
  if (typeof spiciness !== "number" || !Number.isInteger(spiciness) || spiciness < 0 || spiciness > MAX_SPICINESS) {
    return { ok: false, message: `El campo "spiciness" debe ser un número entero entre 0 y ${MAX_SPICINESS}.` };
  }

  const active = body.active;
  if (active !== undefined && typeof active !== "boolean") {
    return { ok: false, message: 'El campo "active" debe ser true o false.' };
  }

  const isNew = body.isNew;
  if (isNew !== undefined && typeof isNew !== "boolean") {
    return { ok: false, message: 'El campo "isNew" debe ser true o false.' };
  }

  const allergens = body.allergens;
  if (allergens !== undefined) {
    if (!Array.isArray(allergens) || !allergens.every(isAllergen)) {
      return { ok: false, message: 'El campo "allergens" debe ser una lista de alérgenos válidos.' };
    }
    if (new Set(allergens).size !== allergens.length) {
      return { ok: false, message: 'El campo "allergens" no puede contener alérgenos repetidos.' };
    }
  }

  return { ok: true, value: { name: name.value, description, price, spiciness, active, isNew, allergens } };
}

export function parseNewDishInput(body: unknown): Parsed<NewDishInput> {
  const dish = parseDishInput(body);
  if (!dish.ok) return dish;
  const sectionId = (body as Record<string, unknown>).sectionId;
  if (typeof sectionId !== "number" || !Number.isSafeInteger(sectionId) || sectionId <= 0) {
    return { ok: false, message: 'El campo "sectionId" debe ser un identificador válido.' };
  }
  return { ok: true, value: { ...dish.value, sectionId } };
}

export function toCents(price: number): number {
  return Math.round(price * 100);
}
