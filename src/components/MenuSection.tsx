import { useId, useState } from "react";
import type { Allergen, Section } from "../../shared/types";
import { formatPrice } from "../format";
import { AllergenList } from "./AllergenList";
import { MinusIcon, PlusIcon } from "./icons";
import { NewBadge } from "./NewBadge";
import { SpicyIcon } from "./SpicyIcon";

export const WIP_MESSAGE = "Work In Progress...";

interface Props {
  section: Section;
  shownAllergens: Allergen[];
}

export function MenuSection({ section, shownAllergens }: Props) {
  const [expanded, setExpanded] = useState(true);
  const contentId = useId();

  return (
    <section className="menu-section" data-testid="menu-section" aria-label={section.title}>
      <h2 className="menu-section-heading">
        <button
          type="button"
          className="menu-section-toggle"
          aria-expanded={expanded}
          aria-controls={contentId}
          onClick={() => setExpanded((value) => !value)}
        >
          <span className="toggle-icon" data-testid="section-toggle-icon" data-state={expanded ? "expanded" : "collapsed"}>
            {expanded ? <MinusIcon /> : <PlusIcon />}
          </span>
          <span className="section-titles">
            <span className="section-title" data-testid="section-title">
              {section.title}
            </span>
            {section.titleJa && (
              <span className="section-title-ja" lang="ja" data-testid="section-title-ja">
                {section.titleJa}
              </span>
            )}
          </span>
          {/* Balances the icon column to keep the titles centred. */}
          <span className="toggle-spacer" aria-hidden="true" />
        </button>
      </h2>
      {/* Collapsed content stays mounted so its height can be animated; inert and
          visibility hide it from assistive technology. */}
      <div
        id={contentId}
        className="section-content"
        data-expanded={expanded}
        inert={!expanded}
        style={expanded ? undefined : { visibility: "hidden" }}
      >
        <div className="section-content-inner">
          {section.dishes.length === 0 ? (
            <p className="wip" data-testid="section-empty">
              {WIP_MESSAGE}
            </p>
          ) : (
            <ul className="dish-list">
              {section.dishes.map((dish) => (
                <li key={dish.id} className="dish" data-testid="dish">
                  <div className="dish-line">
                    <span>
                      <span className="dish-name" data-testid="dish-name">
                        {dish.name}
                      </span>
                      {dish.isNew && <NewBadge />}
                    </span>
                    <SpicyIcon level={dish.spiciness} />
                    <span className="dish-rule" aria-hidden="true" />
                    <span className="dish-price" data-testid="dish-price">
                      {formatPrice(dish.price)}
                    </span>
                  </div>
                  {dish.description && (
                    <p className="dish-description" data-testid="dish-description">
                      {dish.description}
                    </p>
                  )}
                  <AllergenList allergens={dish.allergens.filter((allergen) => shownAllergens.includes(allergen))} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
