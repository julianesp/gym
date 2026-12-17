export const runtime = "edge";


import { getRequestContext } from "@cloudflare/next-on-pages";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

// Imagen del QR de Nequi: data URL de imagen, ya redimensionada en el navegador.
const QR_DATA_URL = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;
const QR_MAX_CHARS = 400_000; // ~300 KB de imagen

// Guardar / actualizar config de pagos del gym (ePayco + Nequi)
export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const body = await request.json() as {
    gymId?: string;
    epaycoPublicKey?: string;
    epaycoPrivateKey?: string;
    nequiNumber?: string;
    /** undefined = no tocar · null = eliminar · string = reemplazar */
    nequiQr?: string | null;
    acceptsNequi: boolean;
    acceptsEpayco: boolean;
  };

  if (typeof body.nequiQr === "string") {
    if (body.nequiQr.length > QR_MAX_CHARS) {
      return NextResponse.json({ error: "La imagen del QR es demasiado pesada" }, { status: 413 });
    }
    if (!QR_DATA_URL.test(body.nequiQr)) {
      return NextResponse.json({ error: "El QR debe ser una imagen PNG, JPG o WebP" }, { status: 400 });
    }
  }

  const { env } = getRequestContext();
  const db: D1Database = (env as unknown as { DB: D1Database }).DB;

  // Si no viene gymId, buscarlo por owner_id
  const gym = body.gymId
    ? await db.prepare(`SELECT id FROM gyms WHERE id = ? AND owner_id = ?`).bind(body.gymId, userId).first<{ id: string }>()
    : await db.prepare(`SELECT id FROM gyms WHERE owner_id = ? LIMIT 1`).bind(userId).first<{ id: string }>();

  if (!gym) return NextResponse.json({ error: "Gimnasio no encontrado" }, { status: 404 });
  const gymId = gym.id;

  const qrProvided = body.nequiQr !== undefined;

  // La llave privada nunca vuelve al cliente, así que un campo vacío significa
  // "no cambiarla", no "borrarla". Lo mismo con el QR cuando no se envía.
  await db
    .prepare(
      `INSERT INTO gym_payment_config (gym_id, epayco_public_key, epayco_private_key, nequi_number, nequi_qr, accepts_nequi, accepts_epayco)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(gym_id) DO UPDATE SET
         epayco_public_key = excluded.epayco_public_key,
         epayco_private_key = COALESCE(excluded.epayco_private_key, gym_payment_config.epayco_private_key),
         nequi_number = excluded.nequi_number,
         nequi_qr = CASE WHEN ? = 1 THEN excluded.nequi_qr ELSE gym_payment_config.nequi_qr END,
         accepts_nequi = excluded.accepts_nequi,
         accepts_epayco = excluded.accepts_epayco,
         updated_at = datetime('now')`
    )
    .bind(
      gymId,
      body.epaycoPublicKey || null,
      body.epaycoPrivateKey || null,
      body.nequiNumber || null,
      qrProvided ? body.nequiQr : null,
      body.acceptsNequi ? 1 : 0,
      body.acceptsEpayco ? 1 : 0,
      qrProvided ? 1 : 0,
    )
    .run();

  return NextResponse.json({ ok: true });
}

// GET — obtener config de pagos del gym del usuario autenticado
export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { env } = getRequestContext();
  const db: D1Database = (env as unknown as { DB: D1Database }).DB;

  const config = await db
    .prepare(
      `SELECT gpc.epayco_public_key, gpc.nequi_number, gpc.nequi_qr, gpc.accepts_nequi, gpc.accepts_epayco,
              (gpc.epayco_private_key IS NOT NULL) AS has_epayco_private_key
       FROM gym_payment_config gpc
       JOIN gyms g ON g.id = gpc.gym_id
       WHERE g.owner_id = ?`
    )
    .bind(userId)
    .first<{
      epayco_public_key: string | null;
      nequi_number: string | null;
      nequi_qr: string | null;
      accepts_nequi: number;
      accepts_epayco: number;
      has_epayco_private_key: number;
    }>();

  return NextResponse.json({ config: config ?? null });
}
