export const runtime = "edge";

import { getDB } from "@/lib/db/client";
import { getCurrentGymId, tenantErrorResponse } from "@/lib/auth/tenant";
import { NextRequest, NextResponse } from "next/server";

type Params = { params: Promise<{ id: string }> };

/** PATCH — registra la salida (check-out) de una asistencia. */
export async function PATCH(_request: NextRequest, { params }: Params) {
  try {
    const gymId = await getCurrentGymId();
    const { id } = await params;

    const res = await getDB()
      .prepare(
        `UPDATE attendances SET check_out_time = datetime('now')
         WHERE id = ? AND gym_id = ? AND check_out_time IS NULL`
      )
      .bind(id, gymId)
      .run();

    if (!res.meta.changes) {
      return NextResponse.json({ error: "Asistencia no encontrada o ya tiene salida" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return tenantErrorResponse(e);
  }
}

/**
 * DELETE — anula una entrada registrada por error.
 * Si consumió una sesión de tiquetera, la devuelve (y reactiva la tiquetera si
 * había quedado agotada).
 */
export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const gymId = await getCurrentGymId();
    const { id } = await params;
    const db = getDB();

    const row = await db
      .prepare(`SELECT ticket_id FROM attendances WHERE id = ? AND gym_id = ?`)
      .bind(id, gymId)
      .first<{ ticket_id: string | null }>();
    if (!row) return NextResponse.json({ error: "Asistencia no encontrada" }, { status: 404 });

    const statements = [db.prepare(`DELETE FROM attendances WHERE id = ? AND gym_id = ?`).bind(id, gymId)];
    if (row.ticket_id) {
      statements.push(
        db
          .prepare(
            `UPDATE member_tickets
             SET remaining_sessions = MIN(total_sessions, remaining_sessions + 1),
                 status = CASE WHEN status = 'depleted' THEN 'active' ELSE status END,
                 updated_at = datetime('now')
             WHERE id = ? AND gym_id = ?`
          )
          .bind(row.ticket_id, gymId)
      );
    }
    await db.batch(statements);

    return NextResponse.json({ ok: true, sessionRefunded: !!row.ticket_id });
  } catch (e) {
    return tenantErrorResponse(e);
  }
}
