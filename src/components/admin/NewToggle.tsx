interface Props {
  dishName: string;
  isNew: boolean;
  onChange: (isNew: boolean) => void;
}

/** Outlined "NUEVO" button that marks a dish as new: blue when marked, greyish when not (AD1.1.2.2.6). */
export function NewToggle({ dishName, isNew, onChange }: Props) {
  return (
    <button
      type="button"
      className="new-toggle"
      aria-pressed={isNew}
      aria-label={`Marcar el plato ${dishName} como nuevo`}
      title={isNew ? "Marcado como nuevo" : "Marcar como nuevo"}
      data-testid="toggle-new"
      onClick={() => onChange(!isNew)}
    >
      NUEVO
    </button>
  );
}
