"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookX,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Globe,
  ShieldCheck,
  CalendarX,
  Undo2,
  Wallet,
  BadgeDollarSign,
} from "lucide-react";

// Beneficios que la plataforma cumple hoy. No incluir cifras ni promesas sin respaldo.
const BENEFITS = [
  {
    icon: BookX,
    title: "Adiós al cuaderno",
    text: "Cada entrada queda registrada con su hora. Ya no dependes de hojas sueltas ni de la memoria del recepcionista.",
  },
  {
    icon: Gauge,
    title: "Sesiones contadas solas",
    text: "Al registrar la entrada se descuenta la sesión. Sabes al instante cuántas le quedan a cada miembro.",
  },
  {
    icon: CalendarX,
    title: "Sin tiqueteras vencidas",
    text: "Solo se descuentan sesiones de tiqueteras vigentes. Si ya venció, te avisa y puedes venderle una nueva ahí mismo.",
  },
  {
    icon: Undo2,
    title: "Los errores se corrigen",
    text: "¿Registraste a quien no era? Anulas la entrada y la sesión vuelve a su tiquetera.",
  },
  {
    icon: Wallet,
    title: "Cobra como ya cobras",
    text: "Efectivo, Nequi con tu propio QR, transferencia o ePayco. El dinero llega directo a tus cuentas.",
  },
  {
    icon: ShieldCheck,
    title: "Tu información es tuya",
    text: "Cada gimnasio tiene su espacio aislado. Ningún otro gimnasio ve tus miembros ni tus ventas.",
  },
  {
    icon: Globe,
    title: "Nada que instalar",
    text: "Funciona en el navegador. Entras con tu cuenta desde el computador de la recepción o desde tu celular.",
  },
  {
    icon: BadgeDollarSign,
    title: "Precio fijo",
    text: "Pagas por gimnasio, no por miembro. Crecer no te sube la mensualidad.",
  },
];

const AUTOPLAY_MS = 5000;

export default function BenefitsSlider() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [pageCount, setPageCount] = useState(BENEFITS.length);

  // Cuántas tarjetas caben por "página" depende del ancho (1, 2 o 3).
  const perPage = useCallback(() => {
    const track = trackRef.current;
    const card = track?.firstElementChild as HTMLElement | null;
    if (!track || !card) return 1;
    return Math.max(1, Math.round(track.clientWidth / card.offsetWidth));
  }, []);

  const goTo = useCallback(
    (i: number) => {
      const track = trackRef.current;
      if (!track) return;
      const pages = BENEFITS.length - perPage() + 1;
      const next = ((i % pages) + pages) % pages;
      const card = track.children[next] as HTMLElement | undefined;
      if (card) track.scrollTo({ left: card.offsetLeft - track.offsetLeft, behavior: "smooth" });
    },
    [perPage]
  );

  // Sincroniza el índice con el scroll (incluye arrastre con el dedo).
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => {
      const card = track.firstElementChild as HTMLElement | null;
      if (!card) return;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      setIndex(Math.round(track.scrollLeft / (card.offsetWidth + gap)));
    };
    const onResize = () => setPageCount(BENEFITS.length - perPage() + 1);
    onResize();
    track.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      track.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [perPage]);

  // Avance automático; se detiene con el cursor encima, con foco o si el usuario
  // prefiere menos movimiento.
  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => goTo(index + 1), AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [index, paused, goTo]);

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Beneficios de usar GymSaaS"
      id="beneficios"
      className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Por qué usarlo en tu gimnasio</h2>
          <p className="mt-3 max-w-xl text-zinc-600 dark:text-zinc-400">
            Lo que cambia en el día a día cuando dejas el cuaderno.
          </p>
        </div>
        <div className="hidden shrink-0 gap-2 sm:flex">
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            aria-label="Beneficio anterior"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-300 text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label="Beneficio siguiente"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-300 text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {BENEFITS.map(({ icon: Icon, title, text }, i) => (
          <article
            key={title}
            aria-roledescription="diapositiva"
            aria-label={`${i + 1} de ${BENEFITS.length}`}
            className="w-[85%] shrink-0 snap-start rounded-2xl border border-zinc-200 bg-white p-6 sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)] dark:border-zinc-800 dark:bg-zinc-900"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-white dark:ring-1 dark:ring-white/15">
              <Icon className="h-5 w-5" />
            </span>
            <h3 className="mt-5 text-lg font-semibold">{title}</h3>
            <p className="mt-2 leading-relaxed text-zinc-600 dark:text-zinc-400">{text}</p>
          </article>
        ))}
      </div>

      <div className="mt-6 flex justify-center gap-1.5">
        {Array.from({ length: pageCount }, (_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Ir al beneficio ${i + 1}`}
            aria-current={i === index}
            className={`h-1.5 rounded-full transition-all ${
              i === index ? "w-6 bg-brand dark:bg-brand-ink" : "w-1.5 bg-zinc-300 hover:bg-zinc-400 dark:bg-zinc-700 dark:hover:bg-zinc-600"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
