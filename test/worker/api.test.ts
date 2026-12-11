import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { BASE, call, createDish, createSection, getAdminMenu, getMenu } from "./helpers";

describe("GET /api/menu", () => {
  it("returns an empty menu when there are no sections (CL1.5)", async () => {
    const response = await call("GET", "/api/menu");
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ sections: [] });
  });

  it("returns sections in creation order with their dishes (CL1.2)", async () => {
    const starters = await createSection("Entrantes");
    const ramen = await createSection("Ramen");
    await createDish(ramen.id, "Tonkotsu", { description: "Caldo de cerdo", price: 13.5, spiciness: 0 });
    await createDish(ramen.id, "Tantanmen", { price: 14, spiciness: 2 });

    const menu = await getMenu();
    expect(menu.sections.map((s) => s.title)).toEqual(["Entrantes", "Ramen"]);
    expect(menu.sections[0]).toEqual({ id: starters.id, title: "Entrantes", titleJa: null, dishes: [] });
    expect(menu.sections[1].dishes).toEqual([
      expect.objectContaining({ name: "Tonkotsu", description: "Caldo de cerdo", price: 13.5, spiciness: 0, sectionId: ramen.id }),
      expect.objectContaining({ name: "Tantanmen", description: null, price: 14, spiciness: 2 }),
    ]);
  });

  it("rejects other methods", async () => {
    const response = await call("POST", "/api/menu", {});
    expect(response.status).toBe(405);
    expect(response.headers.get("Allow")).toBe("GET");
  });
});

describe("sections", () => {
  it("creates a section (AD1.1.1)", async () => {
    const response = await call("POST", "/api/section", { title: "  Postres  " });
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ id: expect.any(Number), title: "Postres", titleJa: null, dishes: [] });
  });

  it("stores an optional Japanese title, trimmed (CL1.2.6)", async () => {
    const response = await call("POST", "/api/section", { title: "Ramen", titleJa: "  ラーメン  " });
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ title: "Ramen", titleJa: "ラーメン" });
    expect((await getMenu()).sections[0]).toMatchObject({ title: "Ramen", titleJa: "ラーメン" });
  });

  it("treats a missing, null or blank Japanese title as none", async () => {
    for (const [title, titleJa] of [["A", undefined], ["B", null], ["C", "   "]]) {
      const response = await call("POST", "/api/section", { title, titleJa });
      expect(await response.json()).toMatchObject({ titleJa: null });
    }
  });

  it("validates the Japanese title", async () => {
    for (const titleJa of [42, "あ".repeat(101)]) {
      const response = await call("POST", "/api/section", { title: "Ramen", titleJa });
      expect(response.status).toBe(400);
    }
  });

  it("updates and clears the Japanese title (AD1.1.2.3)", async () => {
    const section = await createSection("Postres");
    let response = await call("PUT", `/api/section/${section.id}`, { title: "Postres", titleJa: "デザート" });
    expect(await response.json()).toMatchObject({ title: "Postres", titleJa: "デザート" });
    response = await call("PUT", `/api/section/${section.id}`, { title: "Postres", titleJa: "" });
    expect(await response.json()).toMatchObject({ titleJa: null });
  });

  it("requires a title (AD1.1.1.1)", async () => {
    for (const body of [{}, { title: "" }, { title: "   " }, { title: 3 }]) {
      const response = await call("POST", "/api/section", body);
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ error: "VALIDATION_ERROR" });
    }
  });

  it("rejects a duplicate title, ignoring case (AD1.1.1.1.1)", async () => {
    await createSection("Ramen");
    for (const title of ["Ramen", "ramen"]) {
      const response = await call("POST", "/api/section", { title });
      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({
        error: "SECTION_EXISTS",
        message: "Ya existe una sección con ese nombre en la carta.",
      });
    }
    expect((await getMenu()).sections).toHaveLength(1);
  });

  it("renames a section and keeps its dishes (AD1.1.2.1)", async () => {
    const section = await createSection("Ramen");
    await createDish(section.id, "Shoyu");
    const response = await call("PUT", `/api/section/${section.id}`, { title: "Ramens" });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id: section.id, title: "Ramens", dishes: [{ name: "Shoyu" }] });
  });

  it("allows renaming a section to a different case of its own title", async () => {
    const section = await createSection("ramen");
    const response = await call("PUT", `/api/section/${section.id}`, { title: "Ramen" });
    expect(response.status).toBe(200);
  });

  it("rejects renaming a section to an existing title", async () => {
    await createSection("Ramen");
    const drinks = await createSection("Bebidas");
    const response = await call("PUT", `/api/section/${drinks.id}`, { title: "Ramen" });
    expect(response.status).toBe(409);
    expect((await getMenu()).sections.map((s) => s.title)).toEqual(["Ramen", "Bebidas"]);
  });

  it("returns 404 when updating or deleting a missing section", async () => {
    expect((await call("PUT", "/api/section/999", { title: "X" })).status).toBe(404);
    expect((await call("DELETE", "/api/section/999")).status).toBe(404);
    expect((await call("DELETE", "/api/section/abc")).status).toBe(404);
  });

  it("deletes a section and all of its dishes (AD1.1.3.2)", async () => {
    const ramen = await createSection("Ramen");
    const drinks = await createSection("Bebidas");
    await createDish(ramen.id, "Shoyu");
    await createDish(ramen.id, "Miso");
    await createDish(drinks.id, "Agua");

    const response = await call("DELETE", `/api/section/${ramen.id}`);
    expect(response.status).toBe(204);

    const menu = await getMenu();
    expect(menu.sections.map((s) => s.title)).toEqual(["Bebidas"]);
    const { count } = (await env.DB.prepare("SELECT COUNT(*) AS count FROM dishes WHERE section_id = ?")
      .bind(ramen.id)
      .first<{ count: number }>())!;
    expect(count).toBe(0);
  });

  it("rejects invalid JSON", async () => {
    const response = await call("POST", "/api/section", undefined, {
      rawBody: "{not json",
      headers: { "Content-Type": "application/json" },
    });
    expect(response.status).toBe(400);
  });

  it("rejects unsupported methods", async () => {
    expect((await call("PUT", "/api/section", { title: "x" })).status).toBe(405);
    expect((await call("POST", "/api/section/1", { title: "x" })).status).toBe(405);
  });
});

describe("dishes", () => {
  it("creates a dish with all fields (AD1.1.2.2.1)", async () => {
    const section = await createSection("Ramen");
    const response = await call("POST", "/api/dish", {
      sectionId: section.id,
      name: "Tantanmen",
      description: "Picante con sésamo",
      price: 14.9,
      spiciness: 2,
    });
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      id: expect.any(Number),
      sectionId: section.id,
      name: "Tantanmen",
      description: "Picante con sésamo",
      price: 14.9,
      spiciness: 2,
      active: true,
      isNew: false,
      allergens: [],
    });
  });

  it.each([0, 1, 2, 3])("stores a spiciness of %i hot peppers", async (spiciness) => {
    const section = await createSection("Ramen");
    const response = await call("POST", "/api/dish", { sectionId: section.id, name: "Tantanmen", price: 14, spiciness });
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ spiciness });
    expect((await getMenu()).sections[0].dishes[0].spiciness).toBe(spiciness);
  });

  it("defaults spiciness to 0 when omitted", async () => {
    const section = await createSection("Bebidas");
    const response = await call("POST", "/api/dish", { sectionId: section.id, name: "Agua", price: 2 });
    expect(await response.json()).toMatchObject({ spiciness: 0 });
  });

  it("treats the description as optional", async () => {
    const section = await createSection("Bebidas");
    const response = await call("POST", "/api/dish", { sectionId: section.id, name: "Agua", price: 2, spiciness: 0 });
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ description: null });
  });

  it("validates name, price, spiciness and sectionId", async () => {
    const section = await createSection("Ramen");
    const valid = { sectionId: section.id, name: "Shoyu", price: 12, spiciness: 0 };
    const invalid = [
      { ...valid, name: "" },
      { ...valid, price: undefined },
      { ...valid, price: -1 },
      { ...valid, price: "12" },
      { ...valid, spiciness: "yes" },
      { ...valid, spiciness: true },
      { ...valid, spiciness: -1 },
      { ...valid, spiciness: 4 },
      { ...valid, spiciness: 1.5 },
      { ...valid, sectionId: undefined },
      { ...valid, description: 42 },
    ];
    for (const body of invalid) {
      const response = await call("POST", "/api/dish", body);
      expect(response.status, JSON.stringify(body)).toBe(400);
    }
  });

  it("returns 404 when the section does not exist", async () => {
    const response = await call("POST", "/api/dish", { sectionId: 999, name: "Shoyu", price: 12, spiciness: 0 });
    expect(response.status).toBe(404);
  });

  it("rejects a duplicate name in the same section (AD1.1.2.2.1.1)", async () => {
    const section = await createSection("Ramen");
    await createDish(section.id, "Shoyu");
    const response = await call("POST", "/api/dish", { sectionId: section.id, name: "shoyu", price: 1, spiciness: 2 });
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: "DISH_EXISTS",
      message: "Ya existe un plato con ese nombre en esta sección.",
    });
    expect((await getMenu()).sections[0].dishes).toHaveLength(1);
  });

  it("allows the same name in different sections", async () => {
    const lunch = await createSection("Menú del día");
    const dinner = await createSection("Cena");
    await createDish(lunch.id, "Gyozas");
    const response = await call("POST", "/api/dish", { sectionId: dinner.id, name: "Gyozas", price: 6, spiciness: 0 });
    expect(response.status).toBe(201);
  });

  it("updates name, description, price and spiciness (AD1.1.2.2.2)", async () => {
    const section = await createSection("Ramen");
    const dish = await createDish(section.id, "Shoyu", { description: "Clásico", price: 12 });
    const response = await call("PUT", `/api/dish/${dish.id}`, {
      name: "Shoyu especial",
      description: null,
      price: 13.25,
      spiciness: 2,
      active: true,
      isNew: false,
      allergens: [],
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      id: dish.id,
      sectionId: section.id,
      name: "Shoyu especial",
      description: null,
      price: 13.25,
      spiciness: 2,
      active: true,
      isNew: false,
      allergens: [],
    });
  });

  it("rejects renaming a dish to an existing name and leaves the menu unchanged", async () => {
    const section = await createSection("Ramen");
    await createDish(section.id, "Shoyu");
    const miso = await createDish(section.id, "Miso", { price: 12 });
    const before = await getMenu();

    const response = await call("PUT", `/api/dish/${miso.id}`, { name: "Shoyu", price: 99, spiciness: 2 });
    expect(response.status).toBe(409);
    expect(await getMenu()).toEqual(before);
  });

  it("deletes a dish (AD1.1.2.2.3)", async () => {
    const section = await createSection("Ramen");
    const dish = await createDish(section.id, "Shoyu");
    expect((await call("DELETE", `/api/dish/${dish.id}`)).status).toBe(204);
    expect((await getMenu()).sections[0].dishes).toEqual([]);
    expect((await call("DELETE", `/api/dish/${dish.id}`)).status).toBe(404);
  });

  it("returns 404 when updating a missing dish", async () => {
    expect((await call("PUT", "/api/dish/999", { name: "X", price: 1, spiciness: 0 })).status).toBe(404);
  });
});

describe("unknown routes", () => {
  it("returns a JSON 404 for unknown API paths", async () => {
    const response = await call("GET", "/api/unknown");
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ error: "NOT_FOUND" });
  });
});

describe("PUT /api/section/order (AD1.1.4: ordenar secciones)", () => {
  it("adds new sections at the end of the menu", async () => {
    await createSection("Ramen");
    await createSection("Postres");
    await createSection("Bebidas");
    expect((await getMenu()).sections.map((s) => s.title)).toEqual(["Ramen", "Postres", "Bebidas"]);
  });

  it("reorders the sections and returns the updated menu", async () => {
    const ramen = await createSection("Ramen");
    const desserts = await createSection("Postres");
    const starters = await createSection("Entrantes");
    await createDish(ramen.id, "Shoyu");

    const response = await call("PUT", "/api/section/order", { sectionIds: [starters.id, ramen.id, desserts.id] });
    expect(response.status).toBe(200);
    const menu = (await response.json()) as Awaited<ReturnType<typeof getMenu>>;
    expect(menu.sections.map((s) => s.title)).toEqual(["Entrantes", "Ramen", "Postres"]);
    expect(menu.sections[1].dishes.map((d) => d.name)).toEqual(["Shoyu"]);
    expect(await getMenu()).toEqual(menu);
  });

  it("puts sections created after a reorder at the end", async () => {
    const ramen = await createSection("Ramen");
    const desserts = await createSection("Postres");
    await call("PUT", "/api/section/order", { sectionIds: [desserts.id, ramen.id] });
    await createSection("Bebidas");
    expect((await getMenu()).sections.map((s) => s.title)).toEqual(["Postres", "Ramen", "Bebidas"]);
  });

  it("rejects a list that does not match the current sections, without changing the order", async () => {
    const ramen = await createSection("Ramen");
    const desserts = await createSection("Postres");
    for (const sectionIds of [[desserts.id], [desserts.id, ramen.id, 999]]) {
      const response = await call("PUT", "/api/section/order", { sectionIds });
      expect(response.status).toBe(409);
      expect(await response.json()).toMatchObject({ error: "ORDER_CONFLICT" });
    }
    expect((await getMenu()).sections.map((s) => s.title)).toEqual(["Ramen", "Postres"]);
  });

  it("validates the body", async () => {
    for (const body of [{}, { sectionIds: "1,2" }, { sectionIds: [1, "2"] }, { sectionIds: [1, 1] }, { sectionIds: [0] }]) {
      const response = await call("PUT", "/api/section/order", body);
      expect(response.status, JSON.stringify(body)).toBe(400);
    }
  });

  it("only accepts PUT", async () => {
    const response = await call("POST", "/api/section/order", { sectionIds: [] });
    expect(response.status).toBe(405);
  });
});

describe("PUT /api/dish/order (AD1.1.2.2.4: ordenar platos)", () => {
  const names = async (sectionIndex = 0) => (await getMenu()).sections[sectionIndex].dishes.map((d) => d.name);

  it("adds new dishes at the end of their section", async () => {
    const section = await createSection("Ramen");
    await createDish(section.id, "Shoyu");
    await createDish(section.id, "Miso");
    await createDish(section.id, "Tonkotsu");
    expect(await names()).toEqual(["Shoyu", "Miso", "Tonkotsu"]);
  });

  it("reorders the dishes of a section and returns the updated menu", async () => {
    const section = await createSection("Ramen");
    const shoyu = await createDish(section.id, "Shoyu");
    const miso = await createDish(section.id, "Miso");
    const tonkotsu = await createDish(section.id, "Tonkotsu");

    const response = await call("PUT", "/api/dish/order", { sectionId: section.id, dishIds: [tonkotsu.id, shoyu.id, miso.id] });
    expect(response.status).toBe(200);
    const menu = (await response.json()) as Awaited<ReturnType<typeof getMenu>>;
    expect(menu.sections[0].dishes.map((d) => d.name)).toEqual(["Tonkotsu", "Shoyu", "Miso"]);
    expect(await getMenu()).toEqual(menu);
  });

  it("only affects the given section, and new dishes still go last", async () => {
    const ramen = await createSection("Ramen");
    const drinks = await createSection("Bebidas");
    const shoyu = await createDish(ramen.id, "Shoyu");
    const miso = await createDish(ramen.id, "Miso");
    await createDish(drinks.id, "Agua");
    await createDish(drinks.id, "Té");

    await call("PUT", "/api/dish/order", { sectionId: ramen.id, dishIds: [miso.id, shoyu.id] });
    await createDish(ramen.id, "Tonkotsu");
    expect(await names(0)).toEqual(["Miso", "Shoyu", "Tonkotsu"]);
    expect(await names(1)).toEqual(["Agua", "Té"]);
  });

  it("rejects a list that does not match the section's dishes, without changing the order", async () => {
    const ramen = await createSection("Ramen");
    const drinks = await createSection("Bebidas");
    const shoyu = await createDish(ramen.id, "Shoyu");
    const miso = await createDish(ramen.id, "Miso");
    const water = await createDish(drinks.id, "Agua");
    for (const dishIds of [[miso.id], [miso.id, shoyu.id, 999], [miso.id, water.id]]) {
      const response = await call("PUT", "/api/dish/order", { sectionId: ramen.id, dishIds });
      expect(response.status, JSON.stringify(dishIds)).toBe(409);
      expect(await response.json()).toMatchObject({ error: "ORDER_CONFLICT" });
    }
    expect(await names(0)).toEqual(["Shoyu", "Miso"]);
  });

  it("returns 404 for a missing section", async () => {
    const response = await call("PUT", "/api/dish/order", { sectionId: 999, dishIds: [] });
    expect(response.status).toBe(404);
  });

  it("validates the body", async () => {
    const valid = { sectionId: 1, dishIds: [1, 2] };
    for (const body of [{}, { ...valid, sectionId: "1" }, { ...valid, dishIds: "1,2" }, { ...valid, dishIds: [1, "2"] }, { ...valid, dishIds: [1, 1] }, { ...valid, dishIds: [0] }]) {
      const response = await call("PUT", "/api/dish/order", body);
      expect(response.status, JSON.stringify(body)).toBe(400);
    }
  });

  it("only accepts PUT", async () => {
    expect((await call("POST", "/api/dish/order", { sectionId: 1, dishIds: [] })).status).toBe(405);
  });
});

describe("active dishes (CL1.2.7, CL1.2.8, AD1.1.2.2.5)", () => {
  const dish = { name: "Miso", price: 12, spiciness: 1 };
  const shown = async () => (await getMenu()).sections.map((s) => [s.title, s.dishes.map((d) => d.name)]);

  it("shows only the active dishes on the public menu; the admin menu has them all", async () => {
    const section = await createSection("Ramen");
    await createDish(section.id, "Shoyu");
    await createDish(section.id, "Miso", { active: false });
    await createDish(section.id, "Tonkotsu");

    expect(await shown()).toEqual([["Ramen", ["Shoyu", "Tonkotsu"]]]);
    expect((await getAdminMenu()).sections[0].dishes.map((d) => [d.name, d.active])).toEqual([
      ["Shoyu", true],
      ["Miso", false],
      ["Tonkotsu", true],
    ]);
  });

  it("hides a dish when deactivated and shows it again, in its place, when reactivated", async () => {
    const section = await createSection("Ramen");
    await createDish(section.id, "Shoyu");
    const miso = await createDish(section.id, "Miso");
    await createDish(section.id, "Tonkotsu");

    const off = await call("PUT", `/api/dish/${miso.id}`, { ...dish, active: false });
    expect(await off.json()).toMatchObject({ name: "Miso", active: false });
    expect(await shown()).toEqual([["Ramen", ["Shoyu", "Tonkotsu"]]]);

    await call("PUT", `/api/dish/${miso.id}`, { ...dish, active: true });
    expect(await shown()).toEqual([["Ramen", ["Shoyu", "Miso", "Tonkotsu"]]]);
  });

  it("hides a section whose dishes are all inactive, but keeps one that has no dishes (CL1.2.5)", async () => {
    const ramen = await createSection("Ramen");
    await createDish(ramen.id, "Shoyu", { active: false });
    await createDish(ramen.id, "Miso", { active: false });
    await createSection("Postres");

    expect(await shown()).toEqual([["Postres", []]]);
    expect((await getAdminMenu()).sections.map((s) => s.title)).toEqual(["Ramen", "Postres"]);
  });

  it("creates dishes as active, and editing one without `active` keeps its state", async () => {
    const section = await createSection("Ramen");
    const miso = await createDish(section.id, "Miso");
    expect((await getAdminMenu()).sections[0].dishes[0].active).toBe(true);

    await call("PUT", `/api/dish/${miso.id}`, { ...dish, active: false });
    const edited = await call("PUT", `/api/dish/${miso.id}`, { ...dish, price: 13 });
    expect(await edited.json()).toMatchObject({ price: 13, active: false });
  });

  it("can still reorder a section that has inactive dishes", async () => {
    const section = await createSection("Ramen");
    const shoyu = await createDish(section.id, "Shoyu");
    const miso = await createDish(section.id, "Miso", { active: false });
    const response = await call("PUT", "/api/dish/order", { sectionId: section.id, dishIds: [miso.id, shoyu.id] });
    expect(response.status).toBe(200);
    expect((await getAdminMenu()).sections[0].dishes.map((d) => d.name)).toEqual(["Miso", "Shoyu"]);
  });

  it.each(["yes", 1, null])("rejects active = %j", async (active) => {
    const section = await createSection("Ramen");
    const response = await call("POST", "/api/dish", { ...dish, sectionId: section.id, active });
    expect(response.status).toBe(400);
  });
});

describe("new dishes (CL1.2.9, AD1.1.2.2.6)", () => {
  const dish = { name: "Miso", price: 12, spiciness: 1 };

  it("marks and unmarks a dish as new, and the public menu shows it", async () => {
    const section = await createSection("Ramen");
    const miso = await createDish(section.id, "Miso");
    const isNew = async () => (await getMenu()).sections[0].dishes[0].isNew;
    expect(await isNew()).toBe(false);
    await call("PUT", `/api/dish/${miso.id}`, { ...dish, isNew: true });
    expect(await isNew()).toBe(true);
    await call("PUT", `/api/dish/${miso.id}`, { ...dish, isNew: false });
    expect(await isNew()).toBe(false);
  });

  it("changes `isNew` and `active` independently, and editing without them keeps both", async () => {
    const section = await createSection("Ramen");
    const created = await call("POST", "/api/dish", { ...dish, sectionId: section.id, isNew: true });
    const { id } = (await created.json()) as { id: number };
    await call("PUT", `/api/dish/${id}`, { ...dish, active: false });
    const edited = await call("PUT", `/api/dish/${id}`, { ...dish, price: 13 });
    expect(await edited.json()).toMatchObject({ price: 13, active: false, isNew: true });
  });

  it.each(["yes", 1, null])("rejects isNew = %j", async (isNew) => {
    const section = await createSection("Ramen");
    const response = await call("POST", "/api/dish", { ...dish, sectionId: section.id, isNew });
    expect(response.status).toBe(400);
  });
});

describe("allergens (CL1.2.10, AD1.1.2.2.7)", () => {
  const dish = { name: "Miso", price: 12, spiciness: 1 };

  it("adds and removes a dish's allergens, and the public menu returns them in display order", async () => {
    const section = await createSection("Ramen");
    const miso = await createDish(section.id, "Miso");
    const allergens = async () => (await getMenu()).sections[0].dishes[0].allergens;
    expect(await allergens()).toEqual([]);
    await call("PUT", `/api/dish/${miso.id}`, { ...dish, allergens: ["mushrooms", "sesame", "gluten"] });
    expect(await allergens()).toEqual(["gluten", "sesame", "mushrooms"]);
    await call("PUT", `/api/dish/${miso.id}`, { ...dish, allergens: [] });
    expect(await allergens()).toEqual([]);
  });

  it("keeps the allergens when they are omitted, and leaves the other marks unchanged", async () => {
    const section = await createSection("Ramen");
    const created = await call("POST", "/api/dish", { ...dish, sectionId: section.id, isNew: true, allergens: ["soy"] });
    const { id } = (await created.json()) as { id: number };
    const edited = await call("PUT", `/api/dish/${id}`, { ...dish, price: 13 });
    expect(await edited.json()).toMatchObject({ price: 13, isNew: true, allergens: ["soy"] });
    const changed = await call("PUT", `/api/dish/${id}`, { ...dish, allergens: ["milk"] });
    expect(await changed.json()).toMatchObject({ isNew: true, active: true, allergens: ["milk"] });
  });

  it.each(["gluten", null, ["plutonium"], [1], ["soy", "soy"]])("rejects allergens = %j", async (allergens) => {
    const section = await createSection("Ramen");
    const response = await call("POST", "/api/dish", { ...dish, sectionId: section.id, allergens });
    expect(response.status).toBe(400);
  });
});

describe("CSRF protection of write requests (AD1.2.1)", () => {
  const titles = async () => (await getAdminMenu()).sections.map((section) => section.title);

  it("rejects a write whose body is not sent as JSON, as a cross-site form would", async () => {
    for (const contentType of ["text/plain", "application/x-www-form-urlencoded", "multipart/form-data; boundary=x"]) {
      const response = await call("POST", "/api/section", undefined, {
        rawBody: '{"title":"Intrusa","x":"="}',
        headers: { "Content-Type": contentType },
      });
      expect(response.status).toBe(415);
      expect(await response.json()).toMatchObject({ error: "UNSUPPORTED_MEDIA_TYPE" });
    }
    const missing = await call("POST", "/api/section", undefined, { rawBody: '{"title":"Intrusa"}' });
    expect(missing.status).toBe(415);
    expect(await titles()).toEqual([]);
  });

  it("rejects writes from another origin, including the opaque \"null\" origin", async () => {
    const section = await createSection("Ramen");
    const dish = await createDish(section.id, "Miso");
    for (const origin of ["https://evil.example", "null", "https://donburi.test.evil.example"]) {
      const headers = { Origin: origin };
      const requests = [
        call("POST", "/api/section", { title: "Intrusa" }, { headers }),
        call("PUT", `/api/section/${section.id}`, { title: "Cambiada" }, { headers }),
        call("DELETE", `/api/dish/${dish.id}`, undefined, { headers }),
        call("PUT", "/api/section/order", { sectionIds: [section.id] }, { headers }),
      ];
      for (const response of await Promise.all(requests)) {
        expect(response.status).toBe(403);
        expect(await response.json()).toMatchObject({ error: "FORBIDDEN_ORIGIN" });
      }
    }
    const menu = await getAdminMenu();
    expect(menu.sections.map((s) => s.title)).toEqual(["Ramen"]);
    expect(menu.sections[0].dishes).toHaveLength(1);
  });

  it("accepts writes from the site itself, and JSON with a charset", async () => {
    const headers = { Origin: BASE };
    const created = await call("POST", "/api/section", undefined, {
      rawBody: JSON.stringify({ title: "Ramen" }),
      headers: { ...headers, "Content-Type": "application/json; charset=utf-8" },
    });
    expect(created.status).toBe(201);
    const { id } = (await created.json()) as { id: number };
    expect((await call("PUT", `/api/section/${id}`, { title: "Ramen y más" }, { headers })).status).toBe(200);
    expect((await call("DELETE", `/api/section/${id}`, undefined, { headers })).status).toBe(204);
  });

  it("checks the request before authenticating it, without changing the public menu", async () => {
    const response = await call("POST", "/api/section", { title: "Intrusa" }, {
      headers: { Origin: "https://evil.example" },
      envOverrides: { DEV_AUTH_BYPASS: undefined, ACCESS_TEAM_DOMAIN: "x.cloudflareaccess.com", ACCESS_AUD: "aud", ADMIN_EMAILS: "a@b.c" },
    });
    expect(response.status).toBe(403);
    const menu = await call("GET", "/api/menu", undefined, { headers: { Origin: "https://evil.example" } });
    expect(menu.status).toBe(200);
    expect(menu.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  it("never grants a CORS preflight", async () => {
    const response = await call("OPTIONS", "/api/menu", undefined, {
      headers: { Origin: "https://evil.example", "Access-Control-Request-Method": "POST" },
    });
    expect(response.status).toBe(405);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });
});
