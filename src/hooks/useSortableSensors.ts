import { KeyboardSensor, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";

/** Pointer (mouse/touch) and keyboard sensors shared by every sortable list in the admin panel. */
export function useSortableSensors() {
  return useSensors(
    // A small distance threshold so taps and clicks on the handle don't start a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
}
