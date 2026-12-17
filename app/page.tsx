import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Check,
  ClipboardCheck,
  CreditCard,
  Dumbbell,
  LineChart,
  MessagesSquare,
  Ticket,
  Users,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import BenefitsSlider from "@/components/home/BenefitsSlider";

// Única fuente de verdad del precio y la prueba que se muestran en la home.
// Deben coincidir con /api/payments/epayco/create-session y /api/onboarding.
const PRICE = "$79.900";
const TRIAL_DAYS = 14;

type Feature = {
  icon: typeof Users;
  title: string;
  description: string;
};

// Solo lo que ya funciona en la plataforma.
const AVAILABLE: Feature[] = [
  {
    icon: Ticket,
    title: "Tiqueteras",
    description:
      "Crea tus paquetes de sesiones con su precio, número de sesiones y días de vigencia. Por ejemplo: 30 sesiones en 30 días.",
  },
  {
    icon: Users,
    title: "Miembros",
    description: "Registra a tus miembros con sus datos de contacto y consúltalos cuando los necesites.",
  },
  {
    icon: ClipboardCheck,
    title: "Asistencias",
    description:
      "Registra cada entrada. Si el miembro tiene tiquetera activa se le descuenta una sesión; si no, queda como pago en efectivo.",
  },
  {
    icon: CreditCard,
    title: "Tus medios de cobro",
    description:
      "Guarda tus llaves de ePayco, tu número de Nequi y la imagen de tu QR para cobrarle a tus miembros.",
  },
];

// En construcción: se anuncian como tal, sin prometer fecha.
const UPCOMING: Feature[] = [
  { icon: LineChart, title: "Reportes de ingresos", description: "Ventas de tiqueteras y efectivo por día y por mes." },
  { icon: BellRing, title: "Alertas de vencimiento", description: "Aviso cuando a una tiquetera le quedan pocos días o sesiones." },
  { icon: MessagesSquare, title: "Chat del gimnasio", description: "Un canal para hablar con tus miembros." },
];

const STEPS = [
  { title: "Crea tu cuenta", description: "Registra el nombre y los datos de contacto de tu gimnasio. No pedimos tarjeta." },
  { title: "Configura tus tiqueteras", description: "Define los paquetes que vendes y cómo te pagan tus miembros." },
  { title: "Registra miembros y entradas", description: "Agrega a tus miembros y marca su asistencia cada vez que llegan." },
];

const FAQ = [
  {
    q: "¿Necesito tarjeta para la prueba?",
    a: `No. Te registras y usas la plataforma ${TRIAL_DAYS} días sin ingresar ningún medio de pago.`,
  },
  {
    q: "¿Qué pasa cuando termina la prueba?",
    a: `Para seguir usándola pagas la mensualidad de ${PRICE}. Tus datos no se borran.`,
  },
  {
    q: "¿Cómo pago la mensualidad?",
    a: "Con ePayco: tarjeta débito o crédito, PSE y los demás medios que ofrece la pasarela. Pagas mes a mes, sin contrato de permanencia.",
  },
  {
    q: "¿Otros gimnasios pueden ver mis datos?",
    a: "No. Cada gimnasio tiene su propio espacio y solo su dueño accede a sus miembros, tiqueteras y asistencias.",
  },
];

const FOOTER_LINKS = [
  {
    title: "Producto",
    links: [
      { label: "Beneficios", href: "#beneficios" },
      { label: "Funciones", href: "#funciones" },
      { label: "Precio", href: "#precio" },
      { label: "Preguntas frecuentes", href: "#preguntas" },
    ],
  },
  {
    title: "Cuenta",
    links: [
      { label: "Crear cuenta gratis", href: "/sign-up" },
      { label: "Iniciar sesión", href: "/sign-in" },
      { label: "Ir a mi panel", href: "/dashboard" },
      { label: "Pagar suscripción", href: "/suscripcion" },
    ],
  },
];

export default function Home() {
  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      {/* Navegación */}
      {/* data-theme="dark": el navbar es de piedra gris en ambos temas, así que
          su contenido usa siempre las variantes claras (dark:). */}
      <header data-theme="dark" className="stone sticky top-0 z-30 text-zinc-100">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white ring-1 ring-white/15">
              <Dumbbell className="h-4 w-4" />
            </span>
            GymSaaS
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-zinc-300 md:flex">
            <a href="#beneficios" className="transition-colors hover:text-white">Beneficios</a>
            <a href="#funciones" className="transition-colors hover:text-white">Funciones</a>
            <a href="#precio" className="transition-colors hover:text-white">Precio</a>
            <a href="#preguntas" className="transition-colors hover:text-white">Preguntas</a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link
              href="/sign-in"
              className="hidden text-sm font-medium text-zinc-300 hover:text-white sm:inline"
            >
              Iniciar sesión
            </Link>
            <Link
              href="/sign-up"
              className="rounded-lg bg-white px-3.5 py-2 text-sm font-medium text-brand shadow-sm transition-colors hover:bg-zinc-200"
            >
              Probar gratis
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(ellipse_at_top,rgba(61,61,61,0.10),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(212,212,212,0.08),transparent_60%)]"
          />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-3 py-1 text-xs font-medium text-brand dark:border-white/15 dark:bg-white/5 dark:text-brand-ink">
                {TRIAL_DAYS} días gratis · sin tarjeta
              </p>
              <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-balance sm:text-5xl">
                Las tiqueteras y asistencias de tu gimnasio, sin cuaderno ni Excel.
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-zinc-600 dark:text-zinc-400">
                Crea tus paquetes de sesiones, registra a tus miembros y marca cada entrada. La plataforma lleva la
                cuenta de cuántas sesiones le quedan a cada uno.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/sign-up"
                  className="inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-3 font-medium text-white transition-colors hover:bg-brand-hover dark:ring-1 dark:ring-white/15"
                >
                  Empezar {TRIAL_DAYS} días gratis
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/sign-in"
                  className="rounded-lg border border-zinc-300 px-5 py-3 font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
                >
                  Ya tengo cuenta
                </Link>
              </div>
              <p className="mt-4 text-sm text-zinc-500">
                Después {PRICE}/mes por gimnasio. Sin permanencia.
              </p>
            </div>

            {/* Ilustración: cómo se ve una tiquetera (ejemplo, no datos reales) */}
            <div className="relative mx-auto w-full max-w-sm">
              <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl shadow-zinc-900/5 dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-black/40">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">Ejemplo de tiquetera</p>
                    <p className="mt-1 text-lg font-semibold">Mensual · 30 sesiones</p>
                  </div>
                  <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    Activa
                  </span>
                </div>

                <div className="mt-6">
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="text-zinc-500">Sesiones usadas</span>
                    <span className="font-mono font-medium">12 / 30</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                    <div className="h-full w-[40%] rounded-full bg-brand dark:bg-brand-ink" />
                  </div>
                </div>

                <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800/60">
                    <dt className="text-zinc-500">Quedan</dt>
                    <dd className="mt-0.5 font-semibold">18 sesiones</dd>
                  </div>
                  <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800/60">
                    <dt className="text-zinc-500">Vence en</dt>
                    <dd className="mt-0.5 font-semibold">17 días</dd>
                  </div>
                </dl>

                <div className="mt-6 flex items-center gap-2 rounded-lg border border-dashed border-zinc-300 p-3 text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
                  <ClipboardCheck className="h-4 w-4 shrink-0 text-brand dark:text-brand-ink" />
                  Cada entrada registrada descuenta una sesión.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Cómo funciona */}
        <section className="border-y border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/40">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Cómo empiezas</h2>
            <ol className="mt-10 grid gap-8 md:grid-cols-3">
              {STEPS.map((step, i) => (
                <li key={step.title}>
                  <span className="font-mono text-sm font-medium text-brand dark:text-brand-ink">0{i + 1}</span>
                  <h3 className="mt-2 text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-zinc-600 dark:text-zinc-400">{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Beneficios */}
        <BenefitsSlider />

        {/* Funciones */}
        <section id="funciones" className="scroll-mt-20 border-t border-zinc-200 dark:border-zinc-800">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Lo que puedes hacer hoy</h2>
              <p className="mt-3 text-zinc-600 dark:text-zinc-400">
                Esto es lo que ya funciona en la plataforma. Abajo te contamos qué estamos construyendo.
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {AVAILABLE.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="rounded-xl border border-zinc-200 p-6 transition-colors hover:border-brand/40 dark:hover:border-brand-ink/40 dark:border-zinc-800"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand/10 text-brand dark:bg-white/10 dark:text-brand-ink">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-semibold">{title}</h3>
                  <p className="mt-1.5 leading-relaxed text-zinc-600 dark:text-zinc-400">{description}</p>
                </div>
              ))}
            </div>

            <div className="mt-12">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">En construcción</h3>
              <ul className="mt-4 grid gap-3 sm:grid-cols-3">
                {UPCOMING.map(({ icon: Icon, title, description }) => (
                  <li key={title} className="rounded-xl border border-dashed border-zinc-300 p-5 dark:border-zinc-700">
                    <div className="flex items-center gap-2 font-medium">
                      <Icon className="h-4 w-4 text-zinc-400" />
                      {title}
                    </div>
                    <p className="mt-1.5 text-sm text-zinc-500">{description}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Precio */}
        <section
          id="precio"
          className="scroll-mt-20 border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/40"
        >
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2">
            <div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Un solo plan, sin letra pequeña</h2>
              <p className="mt-3 max-w-md text-zinc-600 dark:text-zinc-400">
                Pagas por gimnasio, no por miembro. Pruébalo {TRIAL_DAYS} días y decide si te sirve.
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-8 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-sm font-medium text-zinc-500">Plan mensual</p>
              <p className="mt-2 flex items-baseline gap-1">
                <span className="text-4xl font-bold tracking-tight">{PRICE}</span>
                <span className="text-zinc-500">COP / mes</span>
              </p>
              <ul className="mt-6 space-y-3 text-sm">
                {[
                  `${TRIAL_DAYS} días de prueba, sin tarjeta`,
                  "Miembros y tiqueteras sin límite",
                  "Pago mes a mes con ePayco",
                  "Sin permanencia",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-brand dark:text-brand-ink" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                href="/sign-up"
                className="mt-8 flex items-center justify-center gap-2 rounded-lg bg-brand px-5 py-3 font-medium text-white transition-colors hover:bg-brand-hover dark:ring-1 dark:ring-white/15"
              >
                Empezar prueba gratis
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Preguntas */}
        <section id="preguntas" className="scroll-mt-20">
          <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Preguntas frecuentes</h2>
            <div className="mt-8 divide-y divide-zinc-200 border-y border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
              {FAQ.map(({ q, a }) => (
                <details key={q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                    {q}
                    <span className="text-xl leading-none text-zinc-400 transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 leading-relaxed text-zinc-600 dark:text-zinc-400">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="stone text-zinc-100">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white ring-1 ring-white/15">
                <Dumbbell className="h-4 w-4" />
              </span>
              GymSaaS
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-zinc-300">
              Tiqueteras, miembros y asistencias de tu gimnasio en un solo lugar. {TRIAL_DAYS} días gratis, luego{" "}
              {PRICE}/mes.
            </p>
          </div>

          {FOOTER_LINKS.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h3 className="text-sm font-semibold text-white">{group.title}</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {group.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="text-zinc-300 transition-colors hover:text-white"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-sm text-zinc-400 sm:flex-row sm:px-6">
            <p>© {year} GymSaaS</p>
            <a
              href="https://neurai.dev"
              target="_blank"
              rel="noopener"
              className="group inline-flex items-center gap-2 transition-colors hover:text-white"
            >
              Hecho por
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/neurai-logo.png" alt="" width={24} height={24} className="h-6 w-6 rounded-full ring-1 ring-white/20" />
              <span className="font-medium text-zinc-200 group-hover:text-white">
                neurai.dev
              </span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
