-- Estado del plato (AD1.1.2.2.5): 1 = activo, 0 = desactivado (no se muestra en la carta).
-- Los platos existentes quedan activos.
ALTER TABLE dishes ADD COLUMN active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1));
