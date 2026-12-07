// Selenium integration tests for the public menu: PIC1–PIC6 in requirements.md.
import { readFileSync } from "node:fs";
import path from "node:path";
import { By, type WebDriver } from "selenium-webdriver";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { links, restaurant } from "../../src/config";
import { baseUrl, createDriver, openMenu, readMenu, resetMenu, seedSection, waitFor, waitUntil } from "./helpers";

describe("Carta pública (PIC)", () => {
  let driver: WebDriver;

  beforeAll(async () => {
    driver = await createDriver();
  });

  afterAll(async () => {
    await driver?.quit();
  });

  beforeEach(async () => {
    await resetMenu();
  });

  it("PIC1: un cliente ve la carta vacía con el mensaje de carta vacía", async () => {
    await openMenu(driver);
    const message = await waitFor(driver, "[data-testid=menu-empty]");
    expect(await message.getText()).toBe("Work In Progress...");
    expect(await driver.findElements(By.css("[data-testid=menu-section]"))).toHaveLength(0);
  });

  it("PIC2: un cliente ve una sección con tres platos y una sección vacía con su mensaje", async () => {
    await seedSection("Ramen", [
      { name: "Shoyu", description: "Caldo de soja", price: 12 },
      { name: "Miso", price: 12.5 },
      { name: "Tantanmen", price: 14, spiciness: 3 },
    ]);
    await seedSection("Postres");

    await openMenu(driver);
    expect(await readMenu(driver)).toEqual([
      {
        title: "Ramen",
        dishes: [
          { name: "Shoyu", peppers: 0 },
          { name: "Miso", peppers: 0 },
          { name: "Tantanmen", peppers: 3 },
        ],
        emptyMessage: null,
      },
      { title: "Postres", dishes: [], emptyMessage: "Work In Progress..." },
    ]);
    expect(await driver.findElements(By.css("[data-testid=menu-empty]"))).toHaveLength(0);
  });

  async function symbolsByDish() {
    const result: Record<string, string[]> = {};
    for (const dish of await driver.findElements(By.css("[data-testid=dish]"))) {
      const name = await (await dish.findElement(By.css("[data-testid=dish-name]"))).getText();
      result[name] = [];
      for (const icon of await dish.findElements(By.css("[data-testid=dish-allergens] svg"))) {
        expect(await icon.isDisplayed()).toBe(true);
        result[name].push((await icon.getAttribute("data-allergen"))!);
      }
    }
    return result;
  }

  it("PIC4: sin alérgenos marcados no se muestra ningún icono de alérgeno en los platos", async () => {
    await seedSection("Ramen", [
      { name: "Shoyu", allergens: ["gluten", "soy"] },
      { name: "Vegano" },
    ]);
    await seedSection("Entrantes", [{ name: "Gyozas", allergens: ["gluten", "sesame"] }]);
    await openMenu(driver);
    expect(await symbolsByDish()).toEqual({ Shoyu: [], Vegano: [], Gyozas: [] });

    // Opening the filter without picking anything does not show any either.
    await driver.executeScript("document.getElementById('carta').scrollIntoView()");
    await (await waitFor(driver, "[data-testid=allergen-filter-button]")).click();
    await waitFor(driver, "[data-testid=allergen-filter-panel]");
    expect(await driver.findElements(By.css("[data-testid=allergen-filter-panel] [aria-pressed=true]"))).toHaveLength(0);
    expect(await symbolsByDish()).toEqual({ Shoyu: [], Vegano: [], Gyozas: [] });
  });

  it("PIC5: el cliente indica sus alergias y la carta muestra sus símbolos en los platos que las contienen", async () => {
    await seedSection("Ramen", [
      { name: "Shoyu", allergens: ["gluten", "soy"] },
      { name: "Miso", allergens: ["soy", "sesame"] },
      { name: "Vegano" },
    ]);
    await seedSection("Entrantes", [{ name: "Edamame", allergens: ["soy"] }]);
    const buttons = () => driver.findElements(By.css("[data-testid=allergen-filter-button]"));
    const none = { Shoyu: [], Miso: [], Vegano: [], Edamame: [] };

    await openMenu(driver);
    expect(await buttons()).toHaveLength(0);
    await driver.executeScript("document.getElementById('carta').scrollIntoView()");
    const button = await waitFor(driver, "[data-testid=allergen-filter-button]");
    expect(await button.getText()).toBe("Alérgenos");
    const rect = await button.getRect();
    const viewport = await driver.executeScript<number>("return document.documentElement.clientWidth");
    expect(rect.x + rect.width).toBeGreaterThan(viewport - 30);
    expect(await driver.executeScript<number>("return arguments[0].getBoundingClientRect().top", button)).toBeLessThan(40);

    await button.click();
    const panel = await waitFor(driver, "[data-testid=allergen-filter-panel]");
    expect(await panel.getText()).toContain("Indique los alérgenos que desea visualizar");
    expect(await panel.findElements(By.css("li svg"))).toHaveLength(15);

    const press = async (allergen: string) =>
      (await panel.findElement(By.css(`[data-testid=allergen-${allergen}]`))).click();
    expect(await symbolsByDish()).toEqual(none);
    await press("gluten");
    expect(await symbolsByDish()).toEqual({ ...none, Shoyu: ["gluten"] });
    await press("soy");
    expect(await button.getText()).toBe("Alérgenos (2)");
    expect(await symbolsByDish()).toEqual({ Shoyu: ["gluten", "soy"], Miso: ["soy"], Vegano: [], Edamame: ["soy"] });
    await press("soy");
    await press("gluten");
    expect(await button.getText()).toBe("Alérgenos");
    expect(await symbolsByDish()).toEqual(none);
  });

  it("PIC6: al marcar Gluten aparece su icono en los platos que lo contienen", async () => {
    await seedSection("Ramen", [
      { name: "Shoyu", allergens: ["gluten", "soy"] },
      { name: "Miso", allergens: ["soy"] },
      { name: "Vegano" },
    ]);
    await seedSection("Entrantes", [{ name: "Gyozas", allergens: ["gluten", "sesame"] }]);
    await openMenu(driver);
    await driver.executeScript("document.getElementById('carta').scrollIntoView()");
    await (await waitFor(driver, "[data-testid=allergen-filter-button]")).click();
    const panel = await waitFor(driver, "[data-testid=allergen-filter-panel]");
    const gluten = await panel.findElement(By.css("[data-testid=allergen-gluten]"));
    expect(await gluten.getText()).toBe("Gluten");
    await gluten.click();
    expect(await gluten.getAttribute("aria-pressed")).toBe("true");

    expect(await symbolsByDish()).toEqual({ Shoyu: ["gluten"], Miso: [], Vegano: [], Gyozas: ["gluten"] });
    for (const icon of await driver.findElements(By.css("[data-testid=dish-allergens] svg"))) {
      expect(await icon.getAttribute("aria-label")).toBe("Gluten");
    }
  });

  it("PIC3: el enlace de Instagram lleva al perfil del restaurante", async () => {
    await openMenu(driver);
    const link = await waitFor(driver, "[data-testid=instagram-link]");
    const expected = `https://www.instagram.com/${restaurant.instagramHandle}/`;
    expect(await link.getAttribute("href")).toBe(expected);

    const original = await driver.getWindowHandle();
    await link.click();
    const newHandle = await waitUntil(
      driver,
      async () => (await driver.getAllWindowHandles()).find((handle) => handle !== original),
      "Instagram did not open in a new tab",
    );
    await driver.switchTo().window(newHandle!);
    // The browser navigates to the profile URL (it may redirect within instagram.com).
    const url = await waitUntil(
      driver,
      async () => {
        const current = await driver.getCurrentUrl();
        return current.includes("instagram.com") ? current : false;
      },
      "new tab did not navigate to Instagram",
    );
    expect(url).toContain("instagram.com");
    await driver.close();
    await driver.switchTo().window(original);
  });

  it("Diseño: el logo se desvanece al bajar por la página y reaparece al subir", async () => {
    const dishes = Array.from({ length: 12 }, (_, i) => ({ name: `Plato ${i + 1}`, description: "Descripción", price: 10 }));
    await seedSection("Ramen", dishes);
    await seedSection("Bebidas", dishes);
    await openMenu(driver);
    const header = await waitFor(driver, "[data-testid=menu-header]");
    const headerState = async () => ({
      visible: await header.getAttribute("data-visible"),
      opacity: Number(await header.getCssValue("opacity")),
    });

    await driver.executeScript("window.scrollTo(0, 600)");
    await waitUntil(driver, async () => (await headerState()).opacity === 0, "logo did not fade out on scroll down");
    expect(await headerState()).toEqual({ visible: "false", opacity: 0 });

    await driver.executeScript("window.scrollBy(0, -200)");
    await waitUntil(driver, async () => (await headerState()).opacity === 1, "logo did not reappear on scroll up");
    expect((await headerState()).visible).toBe("true");
    const top = await driver.executeScript<number>("return arguments[0].getBoundingClientRect().top", header);
    expect(Math.abs(top)).toBeLessThan(5);

    const frameSize = () =>
      driver.executeScript<number>("return document.querySelector('.menu-header-inner').getBoundingClientRect().width");
    const fullSize = await driver.executeScript<number>(
      "return parseFloat(getComputedStyle(document.querySelector('.menu-page')).getPropertyValue('--header-size'))",
    );
    await waitUntil(driver, async () => (await frameSize()) < fullSize * 0.6, "header did not shrink when reappearing");
    const logo = await header.findElement(By.css("img"));
    expect(await logo.getAttribute("data-compact")).toBe("true");
    // The header size must not affect the page layout.
    const scrollBefore = await driver.executeScript<number>("return scrollY");
    expect(scrollBefore).toBe(400);

    await driver.executeScript("window.scrollTo(0, 0)");
    await waitUntil(driver, async () => Math.round(await frameSize()) === fullSize, "header did not grow back at the top");
    expect(await logo.getAttribute("data-compact")).toBe("false");
  });

  it("Diseño: al abrir la carta se ven el header, la imagen y la flecha «Carta»; la carta empieza más abajo", async () => {
    // Long enough that the page can scroll the menu to the top of the screen.
    await seedSection("Ramen", Array.from({ length: 12 }, (_, i) => ({ name: `Plato ${i + 1}`, price: 10 })));
    await openMenu(driver);
    type Box = { left: number; right: number; top: number; bottom: number };
    const layout = await driver.executeScript<{
      vw: number; vh: number; octopus: Box; frame: Box; label: Box; letters: Box; arrow: number; menu: number;
    }>(`
      const box = (selector) => document.querySelector(selector).getBoundingClientRect();
      // Where the octopus is actually drawn inside its (object-fit: contain) box.
      const img = document.querySelector(".hero-image img"), b = img.getBoundingClientRect();
      const scale = Math.min(b.width / img.naturalWidth, b.height / img.naturalHeight);
      const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
      const octopus = { left: b.left + (b.width - w) / 2, right: b.left + (b.width + w) / 2, top: b.top + (b.height - h) / 2, bottom: b.top + (b.height + h) / 2 };
      return { vw: document.documentElement.clientWidth, vh: innerHeight, octopus, frame: box(".menu-header-inner"),
               label: box(".hero-scroll-label"), letters: box(".hero-letters"), arrow: box(".hero-scroll-arrow").bottom, menu: box("#carta").top };
    `);
    const { octopus, frame, label, letters } = layout;
    // The octopus is centred and stays clear of the header frame and the "Carta" text.
    expect(Math.abs((octopus.left + octopus.right) / 2 - layout.vw / 2)).toBeLessThan(3);
    expect(octopus.top).toBeGreaterThanOrEqual(frame.bottom);
    expect(octopus.bottom).toBeLessThanOrEqual(label.top);
    expect(octopus.bottom - octopus.top).toBeGreaterThan(200);
    // The lettering is next to the octopus and does not overlap it, the frame or the screen edge.
    expect(letters.left).toBeGreaterThanOrEqual(octopus.right);
    expect(letters.left - octopus.right).toBeLessThan(20);
    expect(letters.top).toBeGreaterThanOrEqual(frame.bottom);
    expect(letters.right).toBeLessThanOrEqual(layout.vw);
    expect(letters.bottom - letters.top).toBeGreaterThan(150);
    // As large as possible: either the art uses the full height above "Carta", or the lettering reaches the right edge.
    const usesHeight = (octopus.bottom - octopus.top) / (label.top - frame.bottom) > 0.75;
    const usesWidth = layout.vw - letters.right < 30;
    expect(usesHeight || usesWidth).toBe(true);
    expect(layout.arrow).toBeLessThanOrEqual(layout.vh);
    expect(layout.menu).toBeGreaterThanOrEqual(layout.vh);
    const animation = await driver.executeScript<string>(
      "return getComputedStyle(document.querySelector('.hero-scroll-arrow')).animationName",
    );
    expect(animation).toBe("hero-nudge");

    await (await waitFor(driver, "[data-testid=scroll-to-menu]")).click();
    await waitUntil(
      driver,
      async () => (await driver.executeScript<number>("return document.querySelector('#carta').getBoundingClientRect().top")) < layout.vh / 2,
      "clicking «Carta» did not scroll to the menu",
    );
  });

  it("Propiedad intelectual: imágenes fuera de los buscadores e ilustración publicada como WebP, no como vector", async () => {
    await openMenu(driver);
    const robots = await driver.executeScript<string>("return document.querySelector('meta[name=robots]')?.content ?? ''");
    expect(robots).toContain("noimageindex");
    for (const selector of [".hero-image img", "[data-testid=hero-letters]"]) {
      const src = await (await waitFor(driver, selector)).getAttribute("src");
      expect(src).toMatch(/\.webp$/);
      const bytes = new Uint8Array(await (await fetch(src!)).arrayBuffer());
      expect(new TextDecoder().decode(bytes)).toContain("Todos los derechos reservados");
    }
    expect(await (await waitFor(driver, "[data-testid=copyright]")).getText()).toContain("Donburi Ramen Bar");
  });

  it("CL1.8: al compartir el enlace, la previsualización muestra el logo del restaurante", async () => {
    const html = await (await fetch(`${baseUrl}/`)).text(); // raw HTML, as read by crawlers
    const tag = (property: string) => html.match(new RegExp(`<meta property="${property}" content="([^"]*)"`))?.[1];
    expect(tag("og:title")).toBe("Donburi Ramen Bar · Carta");
    expect(tag("og:description")).toBeTruthy();
    expect(tag("og:image:alt")).toBe("Logo de Donburi Ramen Bar");
    expect(tag("og:url")).toBe("https://donburi-ramen-bar.com/");
    const image = new URL(tag("og:image")!);
    expect(image.origin).toBe("https://donburi-ramen-bar.com");

    const response = await fetch(`${baseUrl}${image.pathname}`);
    expect(response.headers.get("content-type")).toBe("image/jpeg");
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect(bytes.length).toBeLessThan(300_000);
    expect(new TextDecoder().decode(bytes)).toContain("Todos los derechos reservados");
  });

  it("PIC7 / CL1.9: un buscador puede indexar la carta", async () => {
    const robotsResponse = await fetch(`${baseUrl}/robots.txt`);
    expect(robotsResponse.headers.get("content-type")).toMatch(/^text\/plain/);
    const robots = await robotsResponse.text();
    expect(robots).toMatch(/^User-agent: \*$/m);
    const disallowed = [...robots.matchAll(/^Disallow:\s*(\S*)/gm)].map((match) => match[1]);
    expect(disallowed).toEqual(["/admin"]);
    expect(robots).toMatch(/^Sitemap: https:\/\/donburi-ramen-bar\.com\/sitemap\.xml$/m);

    const sitemapResponse = await fetch(`${baseUrl}/sitemap.xml`);
    expect(sitemapResponse.headers.get("content-type")).toMatch(/xml/);
    const locations = [...(await sitemapResponse.text()).matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => match[1]);
    expect(locations).toEqual(["https://donburi-ramen-bar.com/"]);

    const html = await (await fetch(`${baseUrl}/`)).text();
    expect(html).toContain('<link rel="canonical" href="https://donburi-ramen-bar.com/" />');
    const title = html.match(/<title>([^<]*)<\/title>/)![1];
    const description = html.match(/<meta name="description" content="([^"]*)"/)![1];
    expect(title).toBe(restaurant.name);
    expect(description).toMatch(/Donburi Ramen Bar.*ramen.*Gijón/);

    const jsonLd = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1];
    const { "@context": context, "@graph": graph } = JSON.parse(jsonLd);
    expect(context).toBe("https://schema.org");
    const byType = (type: string) => graph.find((item: { "@type": string }) => item["@type"] === type);
    expect(byType("WebSite")).toEqual({ "@type": "WebSite", name: restaurant.name, url: "https://donburi-ramen-bar.com/" });
    const data = byType("Restaurant");
    expect(data).toMatchObject({
      name: restaurant.name,
      url: "https://donburi-ramen-bar.com/",
      telephone: restaurant.phone,
      sameAs: [links.instagram],
    });
    expect(`${data.address.streetAddress}, ${data.address.addressLocality}`).toBe(restaurant.address);

    expect(html).toContain('<link rel="icon" type="image/svg+xml" href="/favicon.svg" />');
    const favicon = await fetch(`${baseUrl}/favicon.svg`);
    expect(favicon.headers.get("content-type")).toMatch(/^image\/svg\+xml/);
    // The logo drawing with its red kanji on a parchment disc, square and without the lettering.
    const faviconSvg = await favicon.text();
    const [, , width, height] = faviconSvg.match(/viewBox="([^"]*)"/)![1].split(" ").map(Number);
    expect(width).toBe(height);
    expect(faviconSvg).toContain('fill="#b3261e"');
    expect(faviconSvg).toMatch(/<circle [^>]*fill="#efe3d3"/);
    expect(faviconSvg).toContain('clip-path="url(#drawing)"');
    // The dev server does not apply public/_headers, so the deployed headers are checked in the file.
    const headers = readFileSync(path.join(import.meta.dirname, "../../public/_headers"), "utf8");
    const noIndexPaths = [...headers.matchAll(/^(\/\S*)\n\s+X-Robots-Tag: noindex/gm)].map((match) => match[1]);
    expect(noIndexPaths).toContain("/assets/*");
    expect(noIndexPaths).not.toContain("/favicon.svg");
  });
});
