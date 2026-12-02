import { useEffect, useState } from "react";
import type { Allergen, Menu } from "../../shared/types";
import { toggleAllergen, withoutAllergens } from "../allergens";
import { api, errorMessage } from "../api";
import { AllergenFilter } from "../components/AllergenFilter";
import { AllergenLegend } from "../components/AllergenLegend";
import { Footer } from "../components/Footer";
import { Hero, MENU_ANCHOR } from "../components/Hero";
import { Logo } from "../components/Logo";
import { MenuSection, WIP_MESSAGE } from "../components/MenuSection";
import { useShowOnScrollUp } from "../hooks/useShowOnScrollUp";

type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; menu: Menu };

export function MenuPage() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [allergies, setAllergies] = useState<Allergen[]>([]);
  const { visible: logoVisible, atTop } = useShowOnScrollUp();
  // When the header comes back mid-page it is smaller and the logo loses its lettering.
  const compactHeader = !atTop;

  useEffect(() => {
    let cancelled = false;
    api
      .getMenu()
      .then((menu) => !cancelled && setState({ status: "ready", menu }))
      .catch((error: unknown) => !cancelled && setState({ status: "error", message: errorMessage(error) }));
    return () => {
      cancelled = true;
    };
  }, []);

  const menu = state.status === "ready" ? withoutAllergens(state.menu, allergies) : null;
  const hasDishes = menu?.sections.some((section) => section.dishes.length > 0);

  return (
    <div className="menu-page">
      <header
        className={`menu-header${logoVisible ? "" : " menu-header-hidden"}${compactHeader ? " menu-header-compact" : ""}`}
        data-testid="menu-header"
        data-visible={logoVisible}
        data-compact={compactHeader}
      >
        <div className="menu-header-inner">
          <Logo variant="light" compact={compactHeader} />
        </div>
      </header>
      <Hero />
      {state.status === "ready" && state.menu.sections.length > 0 && (
        <AllergenFilter
          anchorId={MENU_ANCHOR}
          selected={allergies}
          onToggle={(allergen) => setAllergies((current) => toggleAllergen(current, allergen))}
        />
      )}
      <div className="page menu-body">
        <main className="menu-main" id={MENU_ANCHOR}>
          {state.status === "loading" && <p className="status">Cargando la carta…</p>}
          {state.status === "error" && (
            <p className="status error" role="alert">
              No se ha podido cargar la carta. {state.message}
            </p>
          )}
          {state.status === "ready" &&
            menu &&
            (state.menu.sections.length === 0 ? (
              <p className="wip wip-menu" data-testid="menu-empty">
                {WIP_MESSAGE}
              </p>
            ) : (
              <>
                {allergies.length > 0 && !hasDishes && (
                  <p className="status" role="status" data-testid="no-dishes">
                    No hay platos sin los alérgenos indicados.
                  </p>
                )}
                {menu.sections.map((section) => (
                  <MenuSection key={section.id} section={section} />
                ))}
                <AllergenLegend />
              </>
            ))}
        </main>
      </div>
      <Footer />
    </div>
  );
}
