-- Alérgenos del plato (AD1.1.2.2.7): claves de shared/types.ts (ALLERGENS) separadas por comas; '' = ninguno.
-- Los platos existentes quedan sin alérgenos hasta que el administrador los añada.
ALTER TABLE dishes ADD COLUMN allergens TEXT NOT NULL DEFAULT '';
