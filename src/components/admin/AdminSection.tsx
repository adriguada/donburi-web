import { closestCenter, DndContext, type DragEndEvent } from "@dnd-kit/core";
import { restrictToParentElement, restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState, type ReactNode } from "react";
import type { Dish, Section } from "../../../shared/types";
import { api, errorMessage } from "../../api";
import { formatPrice } from "../../format";
import { GripIcon, PencilIcon, TrashIcon } from "../icons";
import { useSortableSensors } from "../../hooks/useSortableSensors";
import { SpicyIcon } from "../SpicyIcon";
import { ActiveSwitch } from "./ActiveSwitch";
import { ConfirmDialog } from "./ConfirmDialog";
import { DishForm } from "./DishForm";
import { NewToggle } from "./NewToggle";
import { SectionForm } from "./SectionForm";

interface Props {
  section: Section;
  /** Reloads the menu after a successful change. */
  onChanged: () => Promise<void>;
  /** Moves the dish at index `from` to index `to` within this section (AD1.1.2.2.4). */
  onReorderDishes: (from: number, to: number) => void;
}

const dishAnnouncements = {
  onDragStart: () => "Plato seleccionado. Usa las flechas para moverlo y Espacio para soltarlo.",
  onDragOver: () => "Plato movido.",
  onDragEnd: () => "Plato colocado.",
  onDragCancel: () => "Movimiento cancelado.",
};

/** One dish row, draggable by its handle within the section's list. */
function SortableDish({ dish, editing, children }: { dish: Dish; editing: boolean; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: dish.id,
    disabled: editing,
  });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`admin-dish${editing ? " editing" : ""}${isDragging ? " dragging" : ""}${dish.active ? "" : " inactive"}`}
      data-testid={editing ? undefined : "admin-dish"}
    >
      {!editing && (
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="icon-button drag-handle dish-drag-handle"
          aria-label={`Mover el plato ${dish.name}`}
          title="Arrastra para ordenar"
          data-testid="drag-dish"
          {...attributes}
          {...listeners}
        >
          <GripIcon />
        </button>
      )}
      {children}
    </li>
  );
}

export function AdminSection({ section, onChanged, onReorderDishes }: Props) {
  const dishSensors = useSortableSensors();
  const [editingTitle, setEditingTitle] = useState(false);
  const [editingDishId, setEditingDishId] = useState<number | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
  });

  async function run(action: () => Promise<unknown>) {
    setError(null);
    try {
      await action();
      await onChanged();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  /** Changes only the given flag; the other one is left as stored. */
  const setFlag = (dish: Dish, flag: { active: boolean } | { isNew: boolean }) =>
    run(() =>
      api.updateDish(dish.id, {
        name: dish.name,
        description: dish.description,
        price: dish.price,
        spiciness: dish.spiciness,
        ...flag,
      }),
    );

  return (
    <section
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`admin-section card${isDragging ? " dragging" : ""}`}
      data-testid="admin-section"
      aria-label={section.title}
    >
      {editingTitle ? (
        <SectionForm
          label="Nombre de la sección"
          submitLabel="Guardar"
          initial={{ title: section.title, titleJa: section.titleJa }}
          testId="edit-section-form"
          onCancel={() => setEditingTitle(false)}
          onSubmit={async (input) => {
            await api.updateSection(section.id, input);
            setEditingTitle(false);
            await onChanged();
          }}
        />
      ) : (
        <div className="admin-section-header">
          <button
            type="button"
            ref={setActivatorNodeRef}
            className="icon-button drag-handle"
            aria-label={`Mover la sección ${section.title}`}
            title="Arrastra para ordenar"
            data-testid="drag-section"
            {...attributes}
            {...listeners}
          >
            <GripIcon />
          </button>
          <div className="admin-section-titles">
            <h2 data-testid="admin-section-title">{section.title}</h2>
            {section.titleJa && (
              <p className="section-title-ja" lang="ja" data-testid="admin-section-title-ja">
                {section.titleJa}
              </p>
            )}
          </div>
          <div className="actions">
            <button
              type="button"
              className="icon-button"
              onClick={() => setEditingTitle(true)}
              aria-label="Editar sección"
              title="Editar sección"
              data-testid="edit-section"
            >
              <PencilIcon />
            </button>
            <button
              type="button"
              className="icon-button danger"
              onClick={() => setConfirmingDelete(true)}
              aria-label="Eliminar sección"
              title="Eliminar sección"
              data-testid="delete-section"
            >
              <TrashIcon />
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="form-error" role="alert" data-testid="section-error">
          {error}
        </p>
      )}

      {section.dishes.length === 0 ? (
        <p className="muted">Esta sección no tiene platos.</p>
      ) : (
        <DndContext
          sensors={dishSensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToVerticalAxis, restrictToParentElement]}
          onDragEnd={({ active, over }: DragEndEvent) => {
            if (!over || active.id === over.id) return;
            const from = section.dishes.findIndex((dish) => dish.id === active.id);
            const to = section.dishes.findIndex((dish) => dish.id === over.id);
            onReorderDishes(from, to);
          }}
          accessibility={{
            announcements: dishAnnouncements,
            screenReaderInstructions: { draggable: "Pulsa Espacio para mover el plato." },
          }}
        >
          <SortableContext items={section.dishes.map((dish) => dish.id)} strategy={verticalListSortingStrategy}>
            <ul className="admin-dish-list">
              {section.dishes.map((dish) =>
                editingDishId === dish.id ? (
                  <SortableDish key={dish.id} dish={dish} editing>
                    <DishForm
                      dish={dish}
                      submitLabel="Guardar"
                      testId="edit-dish-form"
                      onCancel={() => setEditingDishId(null)}
                      onSubmit={async (input) => {
                        await api.updateDish(dish.id, input);
                        setEditingDishId(null);
                        await onChanged();
                      }}
                    />
                  </SortableDish>
                ) : (
                  <SortableDish key={dish.id} dish={dish} editing={false}>
                    <div className="admin-dish-info">
                      <span className="dish-name" data-testid="admin-dish-name">
                        {dish.name}
                      </span>
                      <SpicyIcon level={dish.spiciness} />
                      <span className="dish-price">{formatPrice(dish.price)}</span>
                      {!dish.active && <span className="inactive-label">Desactivado</span>}
                      {dish.description && <p className="dish-description">{dish.description}</p>}
                    </div>
                    <div className="actions dish-actions">
                      <ActiveSwitch dish={dish} onToggle={(active) => setFlag(dish, { active })} />
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => setEditingDishId(dish.id)}
                        aria-label="Editar plato"
                        title="Editar plato"
                        data-testid="edit-dish"
                      >
                        <PencilIcon />
                      </button>
                      <button
                        type="button"
                        className="icon-button danger"
                        onClick={() => run(() => api.deleteDish(dish.id))}
                        aria-label="Eliminar plato"
                        title="Eliminar plato"
                        data-testid="delete-dish"
                      >
                        <TrashIcon />
                      </button>
                      <NewToggle dish={dish} onToggle={(isNew) => setFlag(dish, { isNew })} />
                    </div>
                  </SortableDish>
                ),
              )}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      <details className="add-dish">
        <summary>Añadir plato</summary>
        <DishForm
          submitLabel="Añadir plato"
          testId="add-dish-form"
          onSubmit={async (input) => {
            await api.createDish({ ...input, sectionId: section.id });
            await onChanged();
          }}
        />
      </details>

      {confirmingDelete && (
        <ConfirmDialog
          message={`¿Eliminar la sección "${section.title}" y todos sus platos? Esta acción no se puede deshacer.`}
          confirmLabel="Eliminar"
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={() => {
            setConfirmingDelete(false);
            void run(() => api.deleteSection(section.id));
          }}
        />
      )}
    </section>
  );
}
