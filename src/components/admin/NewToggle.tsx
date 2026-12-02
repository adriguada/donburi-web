interface Props {
  dishName?: string;
  isNew: boolean;
  onChange: (isNew: boolean) => void;
}

export function NewToggle({ dishName, isNew, onChange }: Props) {
  return (
    <button
      type="button"
      className="new-toggle"
      aria-pressed={isNew}
      aria-label={dishName ? `Marcar el plato ${dishName} como nuevo` : "Marcar el plato como nuevo"}
      title={isNew ? "Marcado como nuevo" : "Marcar como nuevo"}
      data-testid="toggle-new"
      onClick={() => onChange(!isNew)}
    >
      NUEVO
    </button>
  );
}
