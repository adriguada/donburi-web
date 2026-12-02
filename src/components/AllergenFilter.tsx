import { useEffect, useId, useRef, useState } from "react";
import type { Allergen } from "../../shared/types";
import { useReached } from "../hooks/useReached";
import { AllergenOptions } from "./AllergenOptions";

interface Props {
  /** Id of the element that makes the button appear when scrolled to. */
  anchorId: string;
  selected: Allergen[];
  onToggle: (allergen: Allergen) => void;
}

/**
 * Small "Alérgenos" button at the top right, shown once the customer scrolls
 * down to the menu. Its drop-down panel lets them pick their allergies, whose symbols are then
 * shown on the dishes that contain them (CL1.7).
 */
export function AllergenFilter({ anchorId, selected, onToggle }: Props) {
  const reached = useReached(anchorId);
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const panelId = useId();

  // Pressing outside or Escape closes the panel.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!reached && !open) return null;
  return (
    <div className="allergen-filter" ref={container} data-testid="allergen-filter">
      <button
        type="button"
        className="allergen-filter-button"
        aria-expanded={open}
        aria-controls={panelId}
        data-testid="allergen-filter-button"
        onClick={() => setOpen(!open)}
      >
        Alérgenos{selected.length > 0 && ` (${selected.length})`}
      </button>
      <div id={panelId} className="allergen-filter-panel" hidden={!open} data-testid="allergen-filter-panel">
        <p>Indique los alérgenos que desea visualizar</p>
        <AllergenOptions selected={selected} onToggle={onToggle} />
      </div>
    </div>
  );
}
