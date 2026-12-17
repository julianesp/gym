"use client";

// Carga del checkout de ePayco (Davipay) en el navegador. Patrón tomado de
// neuraidev, probado en producción: elimina scripts viejos y espera a que
// `window.ePayco.checkout` exista, con reintentos.

declare global {
  interface Window {
    ePayco?: {
      checkout: {
        configure: (opts: { key: string; test: boolean }) => {
          open: (data: Record<string, unknown>) => void;
        };
      };
    };
  }
}

export function loadEpayco(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.ePayco?.checkout) {
      resolve();
      return;
    }
    document.querySelectorAll('script[src*="checkout.epayco.co"]').forEach((s) => s.remove());
    const script = document.createElement("script");
    script.src = "https://checkout.epayco.co/checkout.js";
    script.async = false;
    script.onload = () => {
      let attempts = 0;
      const interval = setInterval(() => {
        attempts++;
        if (window.ePayco?.checkout) {
          clearInterval(interval);
          resolve();
        } else if (attempts > 100) {
          clearInterval(interval);
          reject(new Error("ePayco no cargó"));
        }
      }, 100);
    };
    script.onerror = () => reject(new Error("No se pudo cargar ePayco"));
    document.head.appendChild(script);
  });
}

/** Abre el checkout con la config que devuelve una de nuestras rutas create-session. */
export function openEpaycoCheckout(config: Record<string, unknown>): void {
  const { key, test, ...paymentData } = config as { key: string; test: boolean } & Record<string, unknown>;
  window.ePayco!.checkout.configure({ key, test }).open(paymentData);
}
