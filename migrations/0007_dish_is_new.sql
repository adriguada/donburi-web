-- Plato marcado como nuevo (AD1.1.2.2.6): 1 = muestra la etiqueta "NUEVO" en la carta.
ALTER TABLE dishes ADD COLUMN is_new INTEGER NOT NULL DEFAULT 0 CHECK (is_new IN (0, 1));
