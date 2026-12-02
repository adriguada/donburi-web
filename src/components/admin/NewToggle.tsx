import { useState } from "react";
import type { Dish } from "../../../shared/types";

interface Props {
  dish: Dish;
  /** Saves the new mark. Must not throw. */
  onToggle: (isNew: boolean) => Promise<void>;
}

/** Outlined "NUEVO" button that marks a dish as new: blue when marked, greyish when not (AD1.1.2.2.6). */
export function NewToggle({ dish, onToggle }: Props) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="new-toggle"
      aria-pressed={dish.isNew}
      aria-label={`Marcar el plato ${dish.name} como nuevo`}
      title={dish.isNew ? "Marcado como nuevo" : "Marcar como nuevo"}
      disabled={busy}
      data-testid="toggle-new"
      onClick={async () => {
        setBusy(true);
        await onToggle(!dish.isNew);
        setBusy(false);
      }}
    >
      NUEVO
    </button>
  );
}
