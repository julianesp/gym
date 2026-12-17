export const runtime = "edge";

import { getDB } from "@/lib/db/client";
import { getCurrentGymId, tenantErrorResponse } from "@/lib/auth/tenant";
import { todayInColombia } from "@/lib/time";
import { NextRequest, NextResponse } from "next/server";

const PAYMENT_METHODS = ["cash", "nequi", "transfer", "other"] as const;
type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export type ActiveTicket = {
  id: string;
  package_name: string | null;
  total_sessions: number;
  remaining_sessions: number;
  expiration_date: string;
};

/**
 * GET ?memberId=… — tiqueteras vigentes del miembro (con sesiones y sin vencer),
 * la que vence primero va primero: es la que se descuenta al registrar entrada.
 */
export async function GET(request: NextRequest) {
  try {
    const gymId = await getCurrentGymId();
    const memberId = request.nextUrl.searchParams.get("memberId");
    if (!memberId) return NextResponse.json({ error: "memberId requerido" }, { status: 400 });

    const { results } = await getDB()
      .prepare(
        `SELECT mt.id, tp.name AS package_name, mt.total_sessions, mt.remaining_sessions, mt.expiration_date
         FROM member_tickets mt
         LEFT JOIN ticket_packages tp ON tp.id = mt.package_id
         WHERE mt.gym_id = ? AND mt.member_id = ? AND mt.status = 'active'
           AND mt.remaining_sessions > 0 AND mt.expiration_date >= ?
         ORDER BY mt.expiration_date ASC`
      )
      .bind(gymId, memberId, todayInColombia())
      .all<ActiveTicket>();

    return NextResponse.json(results);
  } catch (e) {
    return tenantErrorResponse(e);
  }
}

/**
 * POST — el dueño le vende una tiquetera a un miembro en el gimnasio
 * (pago en efectivo, Nequi, transferencia…). Queda pagada y activa de una vez.
 */
export async function POST(request: NextRequest) {
  try {
    const gymId = await getCurrentGymId();
    const db = getDB();

    const body = (await request.json()) as {
      memberId?: string;
      packageId?: string;
      paymentMethod?: string;
    };

    if (!body.memberId || !body.packageId) {
      return NextResponse.json({ error: "Miembro y tiquetera son obligatorios" }, { status: 400 });
    }
    const method = body.paymentMethod as PaymentMethod;
    if (!PAYMENT_METHODS.includes(method)) {
      return NextResponse.json({ error: "Medio de pago no válido" }, { status: 400 });
    }

    // Ambos deben pertenecer a este gimnasio.
    const [member, pkg] = await Promise.all([
      db.prepare(`SELECT id FROM members WHERE id = ? AND gym_id = ?`).bind(body.memberId, gymId).first<{ id: string }>(),
      db
        .prepare(
          `SELECT id, name, total_sessions, validity_days, price FROM ticket_packages
           WHERE id = ? AND gym_id = ? AND is_active = 1`
        )
        .bind(body.packageId, gymId)
        .first<{ id: string; name: string; total_sessions: number; validity_days: number; price: number }>(),
    ]);

    if (!member) return NextResponse.json({ error: "Miembro no encontrado" }, { status: 404 });
    if (!pkg) return NextResponse.json({ error: "Tiquetera no encontrada o inactiva" }, { status: 404 });

    // Vence al final del día N contado desde hoy (hora Colombia), igual que las
    // tiqueteras pagadas con ePayco: expiration_date es una fecha "YYYY-MM-DD".
    const exp = new Date(`${todayInColombia()}T00:00:00Z`);
    exp.setUTCDate(exp.getUTCDate() + pkg.validity_days);
    const expirationDate = exp.toISOString().slice(0, 10);

    const id = crypto.randomUUID();
    await db
      .prepare(
        `INSERT INTO member_tickets
         (id, member_id, gym_id, package_id, total_sessions, remaining_sessions,
          expiration_date, status, payment_status, payment_amount, payment_method)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 'paid', ?, ?)`
      )
      .bind(id, member.id, gymId, pkg.id, pkg.total_sessions, pkg.total_sessions, expirationDate, pkg.price, method)
      .run();

    const ticket: ActiveTicket = {
      id,
      package_name: pkg.name,
      total_sessions: pkg.total_sessions,
      remaining_sessions: pkg.total_sessions,
      expiration_date: expirationDate,
    };
    return NextResponse.json(ticket, { status: 201 });
  } catch (e) {
    return tenantErrorResponse(e);
  }
}
