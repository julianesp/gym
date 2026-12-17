export const runtime = "edge";

import { currentUser } from "@clerk/nextjs/server";
import { isSuperAdmin } from "@/lib/auth/permissions";
import { NextRequest, NextResponse } from "next/server";

// Pago real de prueba para verificar la integración con ePayco (Davipay) de
// punta a punta: checkout → webhook → firma. No activa ninguna suscripción:
// el webhook lo reconoce por extra3 = "prueba" y solo lo registra en el log.
const TEST_PAYMENT_AMOUNT = 5000; // COP

export async function POST(request: NextRequest) {
  const user = await currentUser();
  const email = user?.emailAddresses[0]?.emailAddress;
  if (!user || !isSuperAdmin(email)) {
    return NextResponse.json({ error: "Solo el super admin puede hacer pagos de prueba" }, { status: 403 });
  }

  const publicKey = process.env.EPAYCO_PUBLIC_KEY;
  if (!publicKey) {
    return NextResponse.json({ error: "Pasarela de pagos no configurada" }, { status: 500 });
  }

  const appUrl = new URL(request.url).origin;
  const amount = String(TEST_PAYMENT_AMOUNT);

  return NextResponse.json({
    config: {
      key: publicKey,
      test: process.env.EPAYCO_TEST === "true",
      invoice: `PRUEBA-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      amount,
      tax: "0",
      tax_base: amount,
      currency: "COP",
      name_billing: user.fullName ?? "Super admin",
      email_billing: email,
      country_billing: "CO",
      description: "Pago de prueba GymSaaS (no activa suscripción)",
      response: `${appUrl}/suscripcion/respuesta`,
      confirmation: `${appUrl}/api/payments/epayco/confirmation`,
      lang: "es",
      autoclick: false,
      external: false,
      extra1: "Pago de prueba",
      extra3: "prueba",
    },
  });
}
