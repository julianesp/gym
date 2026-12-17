export const runtime = "edge";

import { getDB } from "@/lib/db/client";
import { getCurrentGymId, tenantErrorResponse } from "@/lib/auth/tenant";
import { colombiaDayRangeUtc, isValidDay, todayInColombia } from "@/lib/time";
import { NextRequest, NextResponse } from "next/server";

export type AttendanceRow = {
  id: string;
  member_id: string;
  member_name: string | null;
  payment_type: "ticket" | "cash";
  cash_amount: number | null;
  check_in_time: string;
  check_out_time: string | null;
  package_name: string | null;
  remaining_sessions: number | null;
  total_sessions: number | null;
};

/** GET ?date=YYYY-MM-DD (hora Colombia, por defecto hoy) — asistencias del día. */
export async function GET(request: NextRequest) {
  try {
    const gymId = await getCurrentGymId();
    const day = request.nextUrl.searchParams.get("date") ?? todayInColombia();
    if (!isValidDay(day)) return NextResponse.json({ error: "Fecha no válida" }, { status: 400 });

    const { start, end } = colombiaDayRangeUtc(day);
    const { results } = await getDB()
      .prepare(
        `SELECT a.id, a.member_id, m.full_name AS member_name, a.payment_type, a.cash_amount,
                a.check_in_time, a.check_out_time,
                tp.name AS package_name, mt.remaining_sessions, mt.total_sessions
         FROM attendances a
         LEFT JOIN members m ON m.id = a.member_id
         LEFT JOIN member_tickets mt ON mt.id = a.ticket_id
         LEFT JOIN ticket_packages tp ON tp.id = mt.package_id
         WHERE a.gym_id = ? AND a.check_in_time >= ? AND a.check_in_time < ?
         ORDER BY a.check_in_time DESC`
      )
      .bind(gymId, start, end)
      .all<AttendanceRow>();

    return NextResponse.json({ date: day, attendances: results });
  } catch (e) {
    return tenantErrorResponse(e);
  }
}

/**
 * POST — registra la entrada de un miembro.
 *  - mode "ticket": descuenta una sesión de la tiquetera vigente que vence primero.
 *  - mode "cash":   entrada pagada en efectivo por el monto indicado.
 * Si el miembro ya entró hoy responde 409 salvo que venga `allowRepeat: true`.
 */
export async function POST(request: NextRequest) {
  try {
    const gymId = await getCurrentGymId();
    const db = getDB();

    const body = (await request.json()) as {
      memberId?: string;
      mode?: "ticket" | "cash";
      cashAmount?: number;
      allowRepeat?: boolean;
    };

    if (!body.memberId) return NextResponse.json({ error: "Selecciona un miembro" }, { status: 400 });
    if (body.mode !== "ticket" && body.mode !== "cash") {
      return NextResponse.json({ error: "Tipo de entrada no válido" }, { status: 400 });
    }

    const member = await db
      .prepare(`SELECT id, status FROM members WHERE id = ? AND gym_id = ?`)
      .bind(body.memberId, gymId)
      .first<{ id: string; status: string }>();
    if (!member) return NextResponse.json({ error: "Miembro no encontrado" }, { status: 404 });

    const today = todayInColombia();

    if (!body.allowRepeat) {
      const { start, end } = colombiaDayRangeUtc(today);
      const prev = await db
        .prepare(
          `SELECT check_in_time FROM attendances
           WHERE gym_id = ? AND member_id = ? AND check_in_time >= ? AND check_in_time < ?
           ORDER BY check_in_time DESC LIMIT 1`
        )
        .bind(gymId, member.id, start, end)
        .first<{ check_in_time: string }>();
      if (prev) {
        return NextResponse.json(
          { error: "Este miembro ya registró entrada hoy", code: "ALREADY_CHECKED_IN", lastCheckIn: prev.check_in_time },
          { status: 409 }
        );
      }
    }

    const id = crypto.randomUUID();

    if (body.mode === "cash") {
      const amount = Number(body.cashAmount);
      if (!Number.isFinite(amount) || amount <= 0) {
        return NextResponse.json({ error: "Ingresa el valor pagado en efectivo" }, { status: 400 });
      }
      await db
        .prepare(
          `INSERT INTO attendances (id, member_id, gym_id, payment_type, cash_amount)
           VALUES (?, ?, ?, 'cash', ?)`
        )
        .bind(id, member.id, gymId, amount)
        .run();
      return NextResponse.json({ id, paymentType: "cash" }, { status: 201 });
    }

    const ticket = await db
      .prepare(
        `SELECT id FROM member_tickets
         WHERE gym_id = ? AND member_id = ? AND status = 'active'
           AND remaining_sessions > 0 AND expiration_date >= ?
         ORDER BY expiration_date ASC LIMIT 1`
      )
      .bind(gymId, member.id, today)
      .first<{ id: string }>();

    if (!ticket) {
      return NextResponse.json(
        { error: "El miembro no tiene una tiquetera vigente", code: "NO_ACTIVE_TICKET" },
        { status: 409 }
      );
    }

    // batch = una transacción. Ambas sentencias exigen remaining_sessions > 0 sobre
    // el mismo estado, así que o se registran las dos o ninguna (evita que dos
    // entradas simultáneas dejen la tiquetera en negativo).
    const [insert] = await db.batch([
      db
        .prepare(
          `INSERT INTO attendances (id, member_id, gym_id, ticket_id, payment_type)
           SELECT ?, ?, ?, id, 'ticket' FROM member_tickets WHERE id = ? AND remaining_sessions > 0`
        )
        .bind(id, member.id, gymId, ticket.id),
      db
        .prepare(
          `UPDATE member_tickets
           SET remaining_sessions = remaining_sessions - 1,
               status = CASE WHEN remaining_sessions - 1 <= 0 THEN 'depleted' ELSE status END,
               updated_at = datetime('now')
           WHERE id = ? AND remaining_sessions > 0`
        )
        .bind(ticket.id),
    ]);

    if (!insert.meta.changes) {
      return NextResponse.json(
        { error: "La tiquetera se quedó sin sesiones. Intenta de nuevo.", code: "NO_ACTIVE_TICKET" },
        { status: 409 }
      );
    }

    const updated = await db
      .prepare(`SELECT remaining_sessions, total_sessions FROM member_tickets WHERE id = ?`)
      .bind(ticket.id)
      .first<{ remaining_sessions: number; total_sessions: number }>();

    return NextResponse.json(
      {
        id,
        paymentType: "ticket",
        remainingSessions: updated?.remaining_sessions ?? null,
        totalSessions: updated?.total_sessions ?? null,
      },
      { status: 201 }
    );
  } catch (e) {
    return tenantErrorResponse(e);
  }
}
