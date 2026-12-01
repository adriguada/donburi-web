-- Orden de los platos dentro de su sección (AD1.1.2.2.4: el administrador los ordena arrastrándolos).
-- "order" es palabra reservada en SQL: hay que escribirla siempre entre comillas dobles.
ALTER TABLE dishes ADD COLUMN "order" INT NOT NULL DEFAULT 0;

-- Los platos existentes conservan su orden actual (orden de creación).
UPDATE dishes SET "order" = id;
