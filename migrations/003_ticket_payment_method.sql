-- Migración: medio con el que se pagó cada tiquetera (efectivo, nequi, transferencia,
-- epayco, otro). Lo usan la venta manual desde Asistencias y los reportes de ingresos.
-- Ejecutar:  pnpm run db:migrate:ticket-payment        (remoto)
--            pnpm run db:migrate:ticket-payment:local  (local)
ALTER TABLE member_tickets ADD COLUMN payment_method TEXT;
CREATE INDEX IF NOT EXISTS idx_attendances_gym_check_in ON attendances(gym_id, check_in_time);
