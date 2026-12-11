import type { ApiError, ApiErrorCode } from "../shared/types";
import { authenticate, type AuthEnv } from "./auth";
import * as db from "./db";
import {
  parseDishInput,
  parseDishOrder,
  parseId,
  parseNewDishInput,
  parseSectionInput,
  parseSectionOrder,
  type Parsed,
} from "./validation";

export type AppEnv = Env & AuthEnv;

const MESSAGES = {
  sectionExists: "Ya existe una sección con ese nombre en la carta.",
  dishExists: "Ya existe un plato con ese nombre en esta sección.",
  orderConflict: "La carta ha cambiado mientras la ordenabas. Recarga la página e inténtalo de nuevo.",
  sectionNotFound: "La sección no existe.",
  dishNotFound: "El plato no existe.",
  invalidJson: "El cuerpo de la petición no es JSON válido.",
  unauthorized: "Acceso no autorizado.",
  authNotConfigured: "La autenticación de Cloudflare Access no está configurada.",
  forbidden: "Tu cuenta no tiene permiso para administrar la carta.",
  forbiddenOrigin: "Petición rechazada: no procede de la web de la carta.",
  unsupportedMediaType: "El cuerpo de la petición debe enviarse como JSON (Content-Type: application/json).",
  notFound: "Recurso no encontrado.",
};

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function error(code: ApiErrorCode, message: string, status: number): Response {
  return json({ error: code, message } satisfies ApiError, status);
}

function methodNotAllowed(allowed: string[]): Response {
  return new Response(null, { status: 405, headers: { Allow: allowed.join(", ") } });
}

async function readBody<T>(request: Request, parse: (body: unknown) => Parsed<T>): Promise<Parsed<T>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { ok: false, message: MESSAGES.invalidJson };
  }
  return parse(body);
}

/**
 * CSRF protection for write requests, which a browser may send from another site with the admin's
 * session cookie. Those requests carry a foreign `Origin` (or "null"), and only a CORS preflight,
 * which this API never grants, lets them use a JSON content type.
 */
function rejectCrossSiteWrite(request: Request): Response | null {
  if (request.method === "GET" || request.method === "HEAD") return null;
  const origin = request.headers.get("Origin");
  if (origin !== null && origin !== new URL(request.url).origin) {
    return error("FORBIDDEN_ORIGIN", MESSAGES.forbiddenOrigin, 403);
  }
  if (request.method === "DELETE") return null;
  const mediaType = request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (mediaType !== "application/json") return error("UNSUPPORTED_MEDIA_TYPE", MESSAGES.unsupportedMediaType, 415);
  return null;
}

/** Returns an error response if the request is not authenticated, or null if it may proceed. */
async function requireAdmin(request: Request, env: AppEnv): Promise<Response | null> {
  const auth = await authenticate(request, env);
  if (auth.ok) return null;
  if (auth.reason === "not_configured") {
    console.error("ACCESS_TEAM_DOMAIN / ACCESS_AUD / ADMIN_EMAILS are not set; rejecting admin request.");
    return error("AUTH_NOT_CONFIGURED", MESSAGES.authNotConfigured, 500);
  }
  if (auth.reason === "forbidden_email") return error("FORBIDDEN", MESSAGES.forbidden, 403);
  return error("UNAUTHORIZED", MESSAGES.unauthorized, 401);
}

async function handleSections(request: Request, env: AppEnv, rawId: string | undefined): Promise<Response> {
  if (rawId === undefined) {
    if (request.method === "GET") return json(await db.getMenu(env.DB));
    if (request.method !== "POST") return methodNotAllowed(["GET", "POST"]);
    const input = await readBody(request, parseSectionInput);
    if (!input.ok) return error("VALIDATION_ERROR", input.message, 400);
    const result = await db.createSection(env.DB, input.value);
    if (!result.ok) return error("SECTION_EXISTS", MESSAGES.sectionExists, 409);
    return json(result.value, 201);
  }

  const id = parseId(rawId);
  if (id === null) return error("NOT_FOUND", MESSAGES.sectionNotFound, 404);

  switch (request.method) {
    case "PUT": {
      const input = await readBody(request, parseSectionInput);
      if (!input.ok) return error("VALIDATION_ERROR", input.message, 400);
      const result = await db.updateSection(env.DB, id, input.value);
      if (result.ok) return json(result.value);
      return result.reason === "conflict"
        ? error("SECTION_EXISTS", MESSAGES.sectionExists, 409)
        : error("NOT_FOUND", MESSAGES.sectionNotFound, 404);
    }
    case "DELETE":
      return (await db.deleteSection(env.DB, id))
        ? new Response(null, { status: 204 })
        : error("NOT_FOUND", MESSAGES.sectionNotFound, 404);
    default:
      return methodNotAllowed(["PUT", "DELETE"]);
  }
}

async function handleSectionOrder(request: Request, env: AppEnv): Promise<Response> {
  if (request.method !== "PUT") return methodNotAllowed(["PUT"]);
  const input = await readBody(request, parseSectionOrder);
  if (!input.ok) return error("VALIDATION_ERROR", input.message, 400);
  const result = await db.reorderSections(env.DB, input.value.sectionIds);
  if (!result.ok) return error("ORDER_CONFLICT", MESSAGES.orderConflict, 409);
  return json(result.value);
}

async function handleDishOrder(request: Request, env: AppEnv): Promise<Response> {
  if (request.method !== "PUT") return methodNotAllowed(["PUT"]);
  const input = await readBody(request, parseDishOrder);
  if (!input.ok) return error("VALIDATION_ERROR", input.message, 400);
  const result = await db.reorderDishes(env.DB, input.value.sectionId, input.value.dishIds);
  if (result.ok) return json(result.value);
  return result.reason === "conflict"
    ? error("ORDER_CONFLICT", MESSAGES.orderConflict, 409)
    : error("NOT_FOUND", MESSAGES.sectionNotFound, 404);
}

async function handleDishes(request: Request, env: AppEnv, rawId: string | undefined): Promise<Response> {
  if (rawId === undefined) {
    if (request.method !== "POST") return methodNotAllowed(["POST"]);
    const input = await readBody(request, parseNewDishInput);
    if (!input.ok) return error("VALIDATION_ERROR", input.message, 400);
    const result = await db.createDish(env.DB, input.value);
    if (result.ok) return json(result.value, 201);
    return result.reason === "conflict"
      ? error("DISH_EXISTS", MESSAGES.dishExists, 409)
      : error("NOT_FOUND", MESSAGES.sectionNotFound, 404);
  }

  const id = parseId(rawId);
  if (id === null) return error("NOT_FOUND", MESSAGES.dishNotFound, 404);

  switch (request.method) {
    case "PUT": {
      const input = await readBody(request, parseDishInput);
      if (!input.ok) return error("VALIDATION_ERROR", input.message, 400);
      const result = await db.updateDish(env.DB, id, input.value);
      if (result.ok) return json(result.value);
      return result.reason === "conflict"
        ? error("DISH_EXISTS", MESSAGES.dishExists, 409)
        : error("NOT_FOUND", MESSAGES.dishNotFound, 404);
    }
    case "DELETE":
      return (await db.deleteDish(env.DB, id))
        ? new Response(null, { status: 204 })
        : error("NOT_FOUND", MESSAGES.dishNotFound, 404);
    default:
      return methodNotAllowed(["PUT", "DELETE"]);
  }
}

/** Routes API requests. Every route except the public menu requires admin authentication. */
async function handleApi(request: Request, env: AppEnv, path: string): Promise<Response> {
  if (path === "/api/menu") {
    if (request.method !== "GET") return methodNotAllowed(["GET"]);
    return json(await db.getPublicMenu(env.DB));
  }

  const match = /^\/api\/(section|dish)(?:\/([^/]+))?\/?$/.exec(path);
  if (!match) return error("NOT_FOUND", MESSAGES.notFound, 404);

  const denied = rejectCrossSiteWrite(request) ?? (await requireAdmin(request, env));
  if (denied) return denied;

  const [, resource, rawId] = match;
  if (resource === "section" && rawId === "order") return handleSectionOrder(request, env);
  if (resource === "dish" && rawId === "order") return handleDishOrder(request, env);
  return resource === "section" ? handleSections(request, env, rawId) : handleDishes(request, env, rawId);
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;

    if (path.startsWith("/api/")) return handleApi(request, env, path);

    if (path === "/admin" || path.startsWith("/admin/")) {
      const auth = await authenticate(request, env);
      if (!auth.ok) {
        if (auth.reason === "not_configured") return new Response(MESSAGES.authNotConfigured, { status: 500 });
        if (auth.reason === "forbidden_email") return new Response(MESSAGES.forbidden, { status: 403 });
        return new Response(MESSAGES.unauthorized, { status: 401 });
      }
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<AppEnv>;
