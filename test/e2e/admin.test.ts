// Selenium integration tests for the admin panel: PIA1–PIA16 in requirements.md.
import { Origin, By, Key, until, type WebDriver, type WebElement } from "selenium-webdriver";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  adminDish,
  baseUrl,
  adminSection,
  createDriver,
  fill,
  getMenu,
  openAdmin,
  openMenu,
  readMenu,
  resetMenu,
  seedSection,
  waitFor,
  waitUntil,
} from "./helpers";

const RAMEN = [
  { name: "Shoyu", description: "Caldo de soja", price: 12 },
  { name: "Miso", price: 12.5 },
  { name: "Tonkotsu", price: 13.5 },
];

describe("Panel de administración (PIA)", () => {
  let driver: WebDriver;

  beforeAll(async () => {
    driver = await createDriver();
    // Tall enough for the drag tests: both ends of a drag must be in the viewport.
    await driver.manage().window().setRect({ width: 430, height: 1500 });
  });

  afterAll(async () => {
    await driver?.quit();
  });

  beforeEach(async () => {
    await resetMenu();
  });

  async function submitNewSection(title: string, titleJa?: string) {
    const form = await waitFor(driver, "[data-testid=new-section-form]");
    await fill(form, "input[name=title]", title);
    if (titleJa) await fill(form, "input[name=titleJa]", titleJa);
    await form.findElement(By.css("button[type=submit]")).click();
  }

  async function openAddDishForm(sectionTitle: string) {
    const section = await adminSection(driver, sectionTitle);
    await section.findElement(By.css(".add-dish summary")).click();
    return section.findElement(By.css("[data-testid=add-dish-form]"));
  }

  async function openEditDishForm(sectionTitle: string, dishName: string) {
    const section = await adminSection(driver, sectionTitle);
    await (await adminDish(section, dishName)).findElement(By.css("[data-testid=edit-dish]")).click();
    return section.findElement(By.css("[data-testid=edit-dish-form]"));
  }

  async function save(form: WebElement) {
    await form.findElement(By.css("button[type=submit]")).click();
    await driver.wait(until.stalenessOf(form), 10_000, "the edit form did not close");
  }

  async function formError(form: import("selenium-webdriver").WebElement): Promise<string> {
    const error = await driver.wait(until.elementIsVisible(await waitForChild(form, "[data-testid=form-error]")), 10_000);
    return error.getText();
  }

  async function waitForChild(parent: import("selenium-webdriver").WebElement, css: string) {
    return waitUntil(
      driver,
      async () => (await parent.findElements(By.css(css)))[0],
      `element ${css} did not appear`,
    );
  }

  async function adminDishNames(sectionTitle: string): Promise<string[]> {
    const section = await adminSection(driver, sectionTitle);
    const names = await section.findElements(By.css("[data-testid=admin-dish-name]"));
    return Promise.all(names.map((name) => name.getText()));
  }

  it("PIA1: el administrador añade una sección y se ve en la carta con el mensaje de sección vacía", async () => {
    await openAdmin(driver);
    await submitNewSection("Entrantes");
    await adminSection(driver, "Entrantes");

    await openMenu(driver);
    expect(await readMenu(driver)).toEqual([{ title: "Entrantes", dishes: [], emptyMessage: "Work In Progress..." }]);
  });

  it("CL1.2.6: una sección creada con nombre en japonés lo muestra centrado bajo el título en la carta", async () => {
    await openAdmin(driver);
    await submitNewSection("Ramen", "ラーメン");
    await adminSection(driver, "Ramen");

    await openMenu(driver);
    const section = await waitFor(driver, "[data-testid=menu-section]");
    const ja = await section.findElement(By.css("[data-testid=section-title-ja]"));
    expect(await ja.getText()).toBe("ラーメン");
    const layout = await driver.executeScript<{ title: number; ja: number; centre: number; jaBelow: boolean }>(
      `const s = arguments[0].getBoundingClientRect();
       const t = arguments[0].querySelector("[data-testid=section-title]").getBoundingClientRect();
       const j = arguments[0].querySelector("[data-testid=section-title-ja]").getBoundingClientRect();
       return { title: t.left + t.width / 2, ja: j.left + j.width / 2, centre: s.left + s.width / 2, jaBelow: j.top >= t.bottom - 1 };`,
      section,
    );
    expect(Math.abs(layout.title - layout.centre)).toBeLessThan(2);
    expect(Math.abs(layout.ja - layout.centre)).toBeLessThan(2);
    expect(layout.jaBelow).toBe(true);
    // Rendered with Shippori Mincho's Japanese glyphs, not a fallback font.
    expect(await driver.executeScript("return document.fonts.check('16px \"Shippori Mincho\"', 'ラーメン')")).toBe(true);
  });

  it("PIA2: añadir una sección con un nombre existente muestra un error", async () => {
    await seedSection("Ramen");
    await openAdmin(driver);
    await submitNewSection("Ramen");

    const form = await driver.findElement(By.css("[data-testid=new-section-form]"));
    expect(await formError(form)).toBe("Ya existe una sección con ese nombre en la carta.");
    expect((await getMenu()).sections.map((s) => s.title)).toEqual(["Ramen"]);
  });

  it("PIA3: eliminar una sección con platos borra la sección y sus platos de la carta", async () => {
    await seedSection("Ramen", RAMEN);
    await seedSection("Bebidas", [{ name: "Agua", price: 2 }]);
    await openAdmin(driver);

    const section = await adminSection(driver, "Ramen");
    await section.findElement(By.css("[data-testid=delete-section]")).click();
    const dialog = await waitFor(driver, "[data-testid=confirm-dialog]");
    expect(await dialog.getText()).toContain('¿Eliminar la sección "Ramen" y todos sus platos?');
    await dialog.findElement(By.css("[data-testid=confirm-accept]")).click();
    await driver.wait(until.stalenessOf(section), 10_000);

    await openMenu(driver);
    const menu = await readMenu(driver);
    expect(menu.map((s) => s.title)).toEqual(["Bebidas"]);
    expect(menu.flatMap((s) => s.dishes.map((d) => d.name))).toEqual(["Agua"]);
    expect((await getMenu()).sections.flatMap((s) => s.dishes)).toHaveLength(1);
  });

  it("PIA4: editar el título de una sección conserva sus platos", async () => {
    await seedSection("Ramen", RAMEN);
    await openAdmin(driver);

    const section = await adminSection(driver, "Ramen");
    await section.findElement(By.css("[data-testid=edit-section]")).click();
    const form = await section.findElement(By.css("[data-testid=edit-section-form]"));
    await fill(form, "input[name=title]", "Ramen tradicional");
    await form.findElement(By.css("button[type=submit]")).click();
    await adminSection(driver, "Ramen tradicional");

    await openMenu(driver);
    expect(await readMenu(driver)).toEqual([
      {
        title: "Ramen tradicional",
        dishes: RAMEN.map((dish) => ({ name: dish.name, peppers: 0 })),
        emptyMessage: null,
      },
    ]);
  });

  it("PIA5: eliminar un plato, añadir otro y renombrar un tercero se refleja en la carta", async () => {
    await seedSection("Ramen", RAMEN);
    await openAdmin(driver);

    const section = await adminSection(driver, "Ramen");
    await (await adminDish(section, "Miso")).findElement(By.css("[data-testid=delete-dish]")).click();
    await waitUntil(driver, async () => !(await adminDishNames("Ramen")).includes("Miso"), "Miso was not deleted");

    const addForm = await openAddDishForm("Ramen");
    await fill(addForm, "input[name=name]", "Tantanmen");
    await fill(addForm, "textarea[name=description]", "Con sésamo y guindilla");
    await fill(addForm, "input[name=price]", "14.5");
    await addForm.findElement(By.css("button[type=submit]")).click();
    await waitUntil(driver, async () => (await adminDishNames("Ramen")).includes("Tantanmen"), "Tantanmen was not added");

    const editForm = await openEditDishForm("Ramen", "Tonkotsu");
    await fill(editForm, "input[name=name]", "Tonkotsu especial");
    await editForm.findElement(By.css("button[type=submit]")).click();
    await waitUntil(
      driver,
      async () => (await adminDishNames("Ramen")).includes("Tonkotsu especial"),
      "Tonkotsu was not renamed",
    );

    await openMenu(driver);
    const [ramen] = await readMenu(driver);
    expect(ramen.dishes.map((d) => d.name)).toEqual(["Shoyu", "Tonkotsu especial", "Tantanmen"]);
  });

  it("PIA6: renombrar un plato con un nombre existente muestra un error y no cambia la carta", async () => {
    await seedSection("Ramen", RAMEN);
    const before = await getMenu();
    await openAdmin(driver);

    const form = await openEditDishForm("Ramen", "Miso");
    await fill(form, "input[name=name]", "Shoyu");
    await form.findElement(By.css("button[type=submit]")).click();

    expect(await formError(form)).toBe("Ya existe un plato con ese nombre en esta sección.");
    expect(await getMenu()).toEqual(before);
  });

  it("PIA7: añadir un plato con un nombre existente muestra un error y no cambia la carta", async () => {
    await seedSection("Ramen", RAMEN);
    const before = await getMenu();
    await openAdmin(driver);

    const form = await openAddDishForm("Ramen");
    await fill(form, "input[name=name]", "Shoyu");
    await fill(form, "input[name=price]", "9");
    await form.findElement(By.css("button[type=submit]")).click();

    expect(await formError(form)).toBe("Ya existe un plato con ese nombre en esta sección.");
    expect(await getMenu()).toEqual(before);
  });

  it("PIA8: asignar un nivel de picante a un plato muestra ese número de guindillas en la carta", async () => {
    await seedSection("Ramen", RAMEN);
    await openAdmin(driver);

    const form = await openEditDishForm("Ramen", "Miso");
    await form.findElement(By.css("[data-testid=spiciness-option-2]")).click();
    await form.findElement(By.css("button[type=submit]")).click();
    await driver.wait(until.stalenessOf(form), 10_000);

    await openMenu(driver);
    const [ramen] = await readMenu(driver);
    expect(ramen.dishes).toEqual([
      { name: "Shoyu", peppers: 0 },
      { name: "Miso", peppers: 2 },
      { name: "Tonkotsu", peppers: 0 },
    ]);
  });

  it("AD1.1.4.1: el administrador arrastra una sección para cambiar su orden en la carta", async () => {
    await seedSection("Entrantes", [{ name: "Gyozas", price: 6 }]);
    await seedSection("Ramen", RAMEN);
    await seedSection("Postres");
    await openAdmin(driver);

    // Drag "Postres" by its handle above "Entrantes", moving in small steps like a real pointer.
    const handle = await (await adminSection(driver, "Postres")).findElement(By.css("[data-testid=drag-section]"));
    const target = await (await adminSection(driver, "Entrantes")).findElement(By.css("[data-testid=drag-section]"));
    const from = await handle.getRect();
    const to = await target.getRect();
    const dy = Math.round(to.y - from.y - 20);
    let actions = driver.actions({ async: true }).move({ origin: handle }).press();
    for (let step = 1; step <= 10; step++) {
      actions = actions.move({ origin: Origin.POINTER, x: 0, y: Math.round(dy / 10), duration: 50 });
    }
    await actions.release().perform();

    const sectionTitles = async () => {
      const titles = await driver.findElements(By.css("[data-testid=admin-section-title]"));
      return Promise.all(titles.map((title) => title.getText()));
    };
    await waitUntil(
      driver,
      async () => JSON.stringify(await sectionTitles()) === JSON.stringify(["Postres", "Entrantes", "Ramen"]),
      "sections were not reordered in the admin panel",
    );
    await waitUntil(
      driver,
      async () => (await getMenu()).sections.map((section) => section.title).join() === "Postres,Entrantes,Ramen",
      "new order was not saved",
    );

    await openMenu(driver);
    const menu = await readMenu(driver);
    expect(menu.map((section) => section.title)).toEqual(["Postres", "Entrantes", "Ramen"]);
    expect(menu[2].dishes.map((dish) => dish.name)).toEqual(RAMEN.map((dish) => dish.name));
  });

  /** Drags `handle` vertically so it lands just above (`dy` < 0) or below the `target` handle, like a real pointer. */
  async function dragHandle(handle: WebElement, target: WebElement, position: "above" | "below") {
    const from = await handle.getRect();
    const to = await target.getRect();
    const dy = Math.round(to.y - from.y + (position === "above" ? -12 : 12));
    let actions = driver.actions({ async: true }).move({ origin: handle }).press();
    for (let step = 1; step <= 10; step++) {
      actions = actions.move({ origin: Origin.POINTER, x: 0, y: Math.round(dy / 10), duration: 50 });
    }
    await actions.release().perform();
  }

  const dishHandle = async (sectionTitle: string, dishName: string) =>
    (await adminDish(await adminSection(driver, sectionTitle), dishName)).findElement(By.css("[data-testid=drag-dish]"));

  async function expectDishOrder(sectionTitle: string, names: string[]) {
    await waitUntil(
      driver,
      async () => JSON.stringify(await adminDishNames(sectionTitle)) === JSON.stringify(names),
      `${sectionTitle}: expected dishes ${names.join(", ")} in the admin panel`,
    );
    await waitUntil(
      driver,
      async () =>
        (await getMenu()).sections.find((section) => section.title === sectionTitle)!.dishes.map((d) => d.name).join() ===
        names.join(),
      `${sectionTitle}: new dish order was not saved`,
    );
  }

  it("PIA9: el administrador arrastra un plato para cambiar su orden y la carta lo refleja", async () => {
    await seedSection("Ramen", RAMEN);
    await seedSection("Bebidas", [{ name: "Agua", price: 2 }, { name: "Té verde", price: 2.5 }]);
    await openAdmin(driver);

    await dragHandle(await dishHandle("Ramen", "Tonkotsu"), await dishHandle("Ramen", "Shoyu"), "above");
    await expectDishOrder("Ramen", ["Tonkotsu", "Shoyu", "Miso"]);

    await openMenu(driver);
    const menu = await readMenu(driver);
    expect(menu.map((section) => [section.title, section.dishes.map((dish) => dish.name)])).toEqual([
      ["Ramen", ["Tonkotsu", "Shoyu", "Miso"]],
      ["Bebidas", ["Agua", "Té verde"]],
    ]);

    await openAdmin(driver);
    expect(await adminDishNames("Ramen")).toEqual(["Tonkotsu", "Shoyu", "Miso"]);
  });

  it("AD1.1.2.2.4.1: arrastrar un plato hacia abajo lo coloca al final de su sección", async () => {
    await seedSection("Ramen", RAMEN);
    await openAdmin(driver);
    await dragHandle(await dishHandle("Ramen", "Shoyu"), await dishHandle("Ramen", "Tonkotsu"), "below");
    await expectDishOrder("Ramen", ["Miso", "Tonkotsu", "Shoyu"]);
  });

  it("AD1.1.2.2.4.1: los platos también se pueden ordenar con el teclado", async () => {
    await seedSection("Ramen", RAMEN);
    await openAdmin(driver);
    const handle = await dishHandle("Ramen", "Shoyu");
    // Space picks the dish up, arrows move it, Space drops it.
    await handle.sendKeys(Key.SPACE);
    await driver.sleep(150);
    await driver.actions().sendKeys(Key.ARROW_DOWN).perform();
    await driver.sleep(150);
    await driver.actions().sendKeys(Key.ARROW_DOWN).perform();
    await driver.sleep(150);
    await driver.actions().sendKeys(Key.SPACE).perform();
    await expectDishOrder("Ramen", ["Miso", "Tonkotsu", "Shoyu"]);
  });

  /** Clicks a dish's switch and waits until it shows (and the database stores) the new state. */
  async function toggleDish(sectionTitle: string, dishName: string, active: boolean) {
    const toggle = async () =>
      (await adminDish(await adminSection(driver, sectionTitle), dishName)).findElement(By.css("[data-testid=toggle-dish]"));
    await (await toggle()).click();
    await waitUntil(
      driver,
      async () => (await (await toggle()).getAttribute("aria-checked")) === String(active) && (await toggle()).isEnabled(),
      `${dishName}: the switch did not change`,
    );
    const stored = (await getMenu()).sections.find((s) => s.title === sectionTitle)!.dishes.find((d) => d.name === dishName)!;
    expect(stored.active).toBe(active);
  }

  const shownDishes = async () => {
    await openMenu(driver);
    return (await readMenu(driver)).map((section) => [section.title, section.dishes.map((dish) => dish.name)]);
  };

  it("PIA10: con platos activos y desactivados en una sección, la carta solo muestra los activos", async () => {
    await seedSection("Ramen", [RAMEN[0], { ...RAMEN[1], active: false }, RAMEN[2]]);
    expect(await shownDishes()).toEqual([["Ramen", ["Shoyu", "Tonkotsu"]]]);

    await openAdmin(driver);
    expect(await adminDishNames("Ramen")).toEqual(["Shoyu", "Miso", "Tonkotsu"]);
  });

  it("PIA11: un plato desactivado deja de mostrarse y, al reactivarlo, vuelve a mostrarse", async () => {
    await seedSection("Ramen", RAMEN);
    expect(await shownDishes()).toEqual([["Ramen", ["Shoyu", "Miso", "Tonkotsu"]]]);

    await openAdmin(driver);
    await toggleDish("Ramen", "Miso", false);
    expect(await shownDishes()).toEqual([["Ramen", ["Shoyu", "Tonkotsu"]]]);

    await openAdmin(driver);
    await toggleDish("Ramen", "Miso", true);
    expect(await shownDishes()).toEqual([["Ramen", ["Shoyu", "Miso", "Tonkotsu"]]]);
  });

  it("PIA12: al desactivar todos los platos de una sección, no se muestran ni la sección ni sus platos", async () => {
    await seedSection("Ramen", RAMEN);
    await seedSection("Bebidas", [{ name: "Agua", price: 2 }]);
    await openAdmin(driver);
    for (const { name } of RAMEN) await toggleDish("Ramen", name, false);

    expect(await shownDishes()).toEqual([["Bebidas", ["Agua"]]]);
    const text = await driver.findElement(By.css("body")).getText();
    for (const { name } of RAMEN) expect(text).not.toContain(name);
  });

  it("PIA13: al marcar un plato como nuevo se ve la etiqueta ¡NUEVO! en la carta y, al desmarcarlo, desaparece", async () => {
    await seedSection("Ramen", RAMEN);
    const press = async (isNew: boolean) => {
      await openAdmin(driver);
      const dishRow = await adminDish(await adminSection(driver, "Ramen"), "Miso");
      expect(await dishRow.findElements(By.css("[data-testid=toggle-new]"))).toHaveLength(0);
      const form = await openEditDishForm("Ramen", "Miso");
      const button = await form.findElement(By.css("[data-testid=toggle-new]"));
      await button.click();
      expect(await button.getAttribute("aria-pressed")).toBe(String(isNew));
      const color = await button.getCssValue("color");
      expect(color).toMatch(isNew ? /31, 95, 191/ : /138, 123, 110/);
      expect(await button.getCssValue("border-top-color")).toBe(color);
      await save(form);
    };
    const badged = async () => {
      await openMenu(driver);
      const names = [];
      for (const dish of await driver.findElements(By.css("[data-testid=dish]"))) {
        const badges = await dish.findElements(By.css("[data-testid=new-badge]"));
        if (badges.length === 0) continue;
        const name = await dish.findElement(By.css("[data-testid=dish-name]"));
        const [n, b] = [await name.getRect(), await badges[0].getRect()];
        expect(b.x).toBeGreaterThanOrEqual(n.x + n.width);
        expect(await badges[0].getText()).toBe("¡NUEVO!");
        expect(await badges[0].getCssValue("background-color")).toMatch(/31, 95, 191/);
        expect(await badges[0].getCssValue("color")).toMatch(/255, 255, 255/);
        names.push(await name.getText());
      }
      return names;
    };

    await openAdmin(driver);
    const row = await adminDish(await adminSection(driver, "Ramen"), "Miso");
    const toggle = await (await row.findElement(By.css("[data-testid=toggle-dish]"))).getRect();
    const edit = await (await row.findElement(By.css("[data-testid=edit-dish]"))).getRect();
    expect(toggle.x + toggle.width).toBeLessThanOrEqual(edit.x);
    expect(Math.abs(toggle.y + toggle.height / 2 - (edit.y + edit.height / 2))).toBeLessThanOrEqual(2);

    expect(await badged()).toEqual([]);
    await press(true);
    expect(await badged()).toEqual(["Miso"]);
    await press(false);
    expect(await badged()).toEqual([]);
  });

  it("PIA14: los alérgenos que añade el administrador se ven debajo del plato, en el panel y en la carta", async () => {
    await seedSection("Ramen", RAMEN);
    const row = async () => adminDish(await adminSection(driver, "Ramen"), "Miso");
    const symbols = async (dish: WebElement) => {
      const keys = [];
      for (const icon of await dish.findElements(By.css("[data-testid=dish-allergens] svg"))) {
        keys.push(await icon.getAttribute("data-allergen"));
      }
      return keys;
    };
    const onMenu = async () => {
      await openMenu(driver);
      await driver.executeScript("document.getElementById('carta').scrollIntoView()");
      await (await waitFor(driver, "[data-testid=allergen-filter-button]")).click();
      const panel = await waitFor(driver, "[data-testid=allergen-filter-panel]");
      for (const allergen of ["gluten", "soy"]) {
        await (await panel.findElement(By.css(`[data-testid=allergen-${allergen}]`))).click();
      }
      const result: Record<string, string[]> = {};
      for (const dish of await driver.findElements(By.css("[data-testid=dish]"))) {
        const name = await dish.findElement(By.css("[data-testid=dish-name]"));
        result[await name.getText()] = (await symbols(dish)) as string[];
        for (const list of await dish.findElements(By.css("[data-testid=dish-allergens]"))) {
          const [n, l] = [await name.getRect(), await list.getRect()];
          expect(l.y).toBeGreaterThanOrEqual(n.y + n.height);
        }
      }
      return result;
    };

    const press = async (form: WebElement, allergen: string) =>
      form.findElement(By.css(`[data-testid=allergen-${allergen}]`)).click();

    await openAdmin(driver);
    expect(await (await row()).findElements(By.css("[data-testid=add-allergens]"))).toHaveLength(0);
    let form = await openEditDishForm("Ramen", "Miso");
    const options = await form.findElement(By.css("[data-testid=allergen-options]"));
    expect(await options.isDisplayed()).toBe(false);
    await form.findElement(By.css("[data-testid=add-allergens]")).click();
    expect(await options.isDisplayed()).toBe(true);
    expect(await options.findElements(By.css("button svg"))).toHaveLength(15);
    await press(form, "soy");
    await press(form, "gluten");
    expect(await symbols(form)).toEqual(["gluten", "soy"]);
    await save(form);
    await waitUntil(driver, async () => (await symbols(await row())).join() === ["gluten", "soy"].join(), "the panel does not show the saved allergens");
    expect(await onMenu()).toEqual({ Shoyu: [], Miso: ["gluten", "soy"], Tonkotsu: [] });

    await openAdmin(driver);
    form = await openEditDishForm("Ramen", "Miso");
    await form.findElement(By.css("[data-testid=add-allergens]")).click();
    await press(form, "soy");
    await save(form);
    await waitUntil(driver, async () => (await symbols(await row())).join() === ["gluten"].join(), "the panel does not show the saved allergens");
    expect(await onMenu()).toEqual({ Shoyu: [], Miso: ["gluten"], Tonkotsu: [] });
  });

  it("PIA15: un plato se crea marcado como nuevo y con alérgenos desde el menú de creación", async () => {
    await seedSection("Ramen", RAMEN);
    await openAdmin(driver);
    const form = await openAddDishForm("Ramen");
    await fill(form, "input[name=name]", "Tantanmen");
    await fill(form, "input[name=price]", "14.5");
    await form.findElement(By.css("[data-testid=toggle-new]")).click();
    await form.findElement(By.css("[data-testid=add-allergens]")).click();
    for (const allergen of ["sesame", "gluten"]) {
      await form.findElement(By.css(`[data-testid=allergen-${allergen}]`)).click();
    }
    await form.findElement(By.css("button[type=submit]")).click();
    await waitUntil(driver, async () => (await adminDishNames("Ramen")).includes("Tantanmen"), "Tantanmen was not added");

    const row = await adminDish(await adminSection(driver, "Ramen"), "Tantanmen");
    const icons = await row.findElements(By.css("[data-testid=dish-allergens] svg"));
    expect(await Promise.all(icons.map((icon) => icon.getAttribute("data-allergen")))).toEqual(["gluten", "sesame"]);

    const onMenu = async () => {
      const result: Record<string, { isNew: boolean; allergens: (string | null)[] }> = {};
      for (const dish of await driver.findElements(By.css("[data-testid=dish]"))) {
        const name = await (await dish.findElement(By.css("[data-testid=dish-name]"))).getText();
        const symbols = await dish.findElements(By.css("[data-testid=dish-allergens] svg"));
        result[name] = {
          isNew: (await dish.findElements(By.css("[data-testid=new-badge]"))).length === 1,
          allergens: await Promise.all(symbols.map((symbol) => symbol.getAttribute("data-allergen"))),
        };
      }
      return result;
    };
    const plain = { isNew: false, allergens: [] };
    await openMenu(driver);
    expect(await onMenu()).toEqual({ Shoyu: plain, Miso: plain, Tonkotsu: plain, Tantanmen: { isNew: true, allergens: [] } });
    await driver.executeScript("document.getElementById('carta').scrollIntoView()");
    await (await waitFor(driver, "[data-testid=allergen-filter-button]")).click();
    const panel = await waitFor(driver, "[data-testid=allergen-filter-panel]");
    await (await panel.findElement(By.css("[data-testid=allergen-gluten]"))).click();
    expect((await onMenu()).Tantanmen).toEqual({ isNew: true, allergens: ["gluten"] });
  });

  describe("PIA16 (AD1.2.1): una web externa no puede modificar la carta con la sesión del administrador", () => {
    /** Opens a page from another origin (a data: URL, whose origin is opaque) with the given HTML. */
    const openHostilePage = (html: string) => driver.get(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);

    /** A form can send a JSON-looking body as text/plain without a CORS preflight. */
    async function submitForm(path: string, json: Record<string, unknown>) {
      const body = JSON.stringify({ ...json, x: "" }).slice(0, -2); // ends in ,"x":" so the form's "=" lands inside a string
      const name = body.replace(/"/g, "&quot;");
      await openHostilePage(
        `<form method="post" enctype="text/plain" action="${baseUrl}${path}"><input name="${name}" value='"}'></form>` +
          "<script>document.forms[0].submit()</script>",
      );
      await waitUntil(driver, async () => (await driver.getCurrentUrl()).startsWith(baseUrl), "the form was not submitted");
    }

    it("rejects a cross-site form that creates a section or a dish", async () => {
      const sectionId = await seedSection("Ramen", [{ name: "Shoyu", price: 12 }]);

      await submitForm("/api/section", { title: "Intrusa" });
      await submitForm("/api/dish", { sectionId, name: "Plato falso", price: 0 });

      const menu = await getMenu();
      expect(menu.sections.map((section) => section.title)).toEqual(["Ramen"]);
      expect(menu.sections[0].dishes.map((dish) => dish.name)).toEqual(["Shoyu"]);
    });

    it("cannot send JSON, PUT or DELETE requests from another origin (blocked by the browser's CORS preflight)", async () => {
      const sectionId = await seedSection("Ramen", [{ name: "Shoyu", price: 12 }]);
      const dishId = (await getMenu()).sections[0].dishes[0].id;
      await openHostilePage("<p>hostile</p>");

      const attempt = (method: string, path: string, body?: unknown) =>
        driver.executeAsyncScript<string>(
          `const [url, method, body, done] = arguments;
           fetch(url, { method, credentials: "include", headers: body ? { "Content-Type": "application/json" } : {},
                        body: body ? JSON.stringify(body) : undefined })
             .then((response) => done("sent " + response.status), (error) => done("blocked " + error.name));`,
          `${baseUrl}${path}`,
          method,
          body ?? null,
        );
      expect(await attempt("POST", "/api/section", { title: "Intrusa" })).toBe("blocked TypeError");
      expect(await attempt("PUT", `/api/section/${sectionId}`, { title: "Cambiada" })).toBe("blocked TypeError");
      expect(await attempt("DELETE", `/api/dish/${dishId}`)).toBe("blocked TypeError");

      const menu = await getMenu();
      expect(menu.sections.map((section) => section.title)).toEqual(["Ramen"]);
      expect(menu.sections[0].dishes).toHaveLength(1);
    });
  });
});
