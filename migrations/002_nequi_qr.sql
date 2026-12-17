-- Migración: imagen del QR de Nequi que el dueño del gym muestra a sus miembros.
-- Se guarda como data URL (image/png|jpeg|webp en base64), redimensionada en el
-- navegador a máx. 600px, así que pesa pocas decenas de KB.
-- Ejecutar:  pnpm run db:migrate:nequi-qr        (remoto)
--            pnpm run db:migrate:nequi-qr:local  (local)
ALTER TABLE gym_payment_config ADD COLUMN nequi_qr TEXT;
