import { useState } from "react";
import type { Dish } from "../../../shared/types";

interface Props {
  dish: Dish;
  /** Saves the new state. Must not throw. */
  onToggle: (active: boolean) => Promise<void>;
}

/** Sliding switch that shows or hides a dish on the public menu (AD1.1.2.2.5). */
export function ActiveSwitch({ dish, onToggle }: Props) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      role="switch"
      className="active-switch"
      aria-checked={dish.active}
      aria-label={`Mostrar el plato ${dish.name} en la carta`}
      title={dish.active ? "Activo: se muestra en la carta" : "Desactivado: no se muestra en la carta"}
      disabled={busy}
      data-testid="toggle-dish"
      onClick={async () => {
        setBusy(true);
        await onToggle(!dish.active);
        setBusy(false);
      }}
    >
      <span className="active-switch-thumb" aria-hidden="true" />
    </button>
  );
}
