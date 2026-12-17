-- Migración: pone al día una D1 creada con un esquema anterior a d1-schema.sql.
-- Detectado en producción (2026-12-17): faltaban gyms.city, gyms.trial_ends_at,
-- la tabla gym_payment_config y member_tickets.payment_method.
--
-- Incluye lo de 002_nequi_qr.sql y 003_ticket_payment_method.sql: en una base
-- que corra esta migración NO hay que correr esas dos.
-- Ejecutar:  pnpm run db:migrate:sync        (remoto)
--            pnpm run db:migrate:sync:local  (local)

ALTER TABLE gyms ADD COLUMN city TEXT;
-- ALTER ADD COLUMN no acepta datetime('now') como default; el onboarding lo
-- envía explícito. Los gyms ya existentes reciben 14 días desde hoy.
ALTER TABLE gyms ADD COLUMN trial_ends_at TEXT;
UPDATE gyms SET trial_ends_at = datetime('now', '+14 days') WHERE trial_ends_at IS NULL;

CREATE TABLE IF NOT EXISTS gym_payment_config (
    gym_id TEXT PRIMARY KEY REFERENCES gyms(id) ON DELETE CASCADE,
    epayco_public_key TEXT,
    epayco_private_key TEXT,
    nequi_number TEXT,
    nequi_qr TEXT,
    accepts_epayco INTEGER DEFAULT 0,
    accepts_nequi INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

ALTER TABLE member_tickets ADD COLUMN payment_method TEXT;
CREATE INDEX IF NOT EXISTS idx_attendances_gym_check_in ON attendances(gym_id, check_in_time);
