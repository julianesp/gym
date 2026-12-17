"use client";

import { useState } from "react";
import { FlaskConical } from "lucide-react";
import { loadEpayco, openEpaycoCheckout } from "@/lib/epayco-client";

// Abre un pago real de $5.000 con la cuenta ePayco de GymSaaS para probar el
// flujo completo. El webhook lo registra sin activar ninguna suscripción.
export default function TestPaymentButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setLoading(true);
    setError(null);
    try {
      await loadEpayco();
      const res = await fetch("/api/payments/epayco/test-session", { method: "POST" });
      const data = (await res.json()) as { config?: Record<string, unknown>; error?: string };
      if (!res.ok || !data.config) throw new Error(data.error ?? "No se pudo iniciar el pago de prueba");
      openEpaycoCheckout(data.config);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={start}
        disabled={loading}
        title="Cobra $5.000 reales con ePayco para probar el webhook. No activa ninguna suscripción."
        className="inline-flex items-center gap-2 rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-gray-200 transition-colors hover:bg-gray-800 disabled:opacity-50"
      >
        <FlaskConical className="h-4 w-4" />
        {loading ? "Abriendo…" : "Pago de prueba $5.000"}
      </button>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
