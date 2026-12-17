"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Banknote,
  CheckCircle,
  Clock,
  LogOut,
  Search,
  Ticket,
  Undo2,
  UserRound,
  X,
} from "lucide-react";

type Member = { id: string; full_name: string; email: string; phone: string | null; status: string };
type Package = { id: string; name: string; total_sessions: number; validity_days: number; price: number; is_active: number };
type ActiveTicket = {
  id: string;
  package_name: string | null;
  total_sessions: number;
  remaining_sessions: number;
  expiration_date: string;
};
type AttendanceRow = {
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

const PAYMENT_METHODS = [
  { value: "cash", label: "Efectivo" },
  { value: "nequi", label: "Nequi" },
  { value: "transfer", label: "Transferencia" },
  { value: "other", label: "Otro" },
] as const;

const money = (n: number) => `$${Math.round(n).toLocaleString("es-CO")}`;

// D1 guarda UTC "YYYY-MM-DD HH:MM:SS"; se muestra en hora de Colombia.
const time = (utc: string) =>
  new Date(utc.replace(" ", "T") + "Z").toLocaleTimeString("es-CO", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Bogota",
  });

const longDate = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = (await res.json().catch(() => ({}))) as T & { error?: string; code?: string };
  if (!res.ok) {
    const err = new Error(data.error ?? "Error inesperado") as Error & { code?: string; data?: unknown };
    err.code = data.code;
    err.data = data;
    throw err;
  }
  return data;
}

export default function AttendancePage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [day, setDay] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Member | null>(null);
  const [tickets, setTickets] = useState<ActiveTicket[] | null>(null);

  const [mode, setMode] = useState<"ticket" | "cash">("ticket");
  const [cashAmount, setCashAmount] = useState("");
  const [saleOpen, setSaleOpen] = useState(false);
  const [salePackage, setSalePackage] = useState("");
  const [saleMethod, setSaleMethod] = useState<string>("cash");

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err" | "warn"; text: string } | null>(null);
  const [repeatPending, setRepeatPending] = useState(false);

  const loadDay = useCallback(async () => {
    const data = await api<{ date: string; attendances: AttendanceRow[] }>("/api/attendance");
    setDay(data.date);
    setRows(data.attendances);
  }, []);

  useEffect(() => {
    Promise.all([
      api<Member[]>("/api/members").then(setMembers),
      api<Package[]>("/api/tickets").then((p) => setPackages(p.filter((x) => x.is_active))),
      loadDay(),
    ])
      .catch((e: Error) => setLoadError(e.message))
      .finally(() => setLoading(false));
  }, [loadDay]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return members
      .filter(
        (m) =>
          m.full_name.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          (m.phone ?? "").includes(q)
      )
      .slice(0, 6);
  }, [members, query]);

  const selectMember = async (m: Member) => {
    setSelected(m);
    setQuery("");
    setMessage(null);
    setRepeatPending(false);
    setSaleOpen(false);
    setCashAmount("");
    setTickets(null);
    try {
      const t = await api<ActiveTicket[]>(`/api/member-tickets?memberId=${encodeURIComponent(m.id)}`);
      setTickets(t);
      setMode(t.length ? "ticket" : "cash");
    } catch (e) {
      setMessage({ type: "err", text: (e as Error).message });
      setTickets([]);
    }
  };

  const clearSelection = () => {
    setSelected(null);
    setTickets(null);
    setMessage(null);
    setRepeatPending(false);
    setSaleOpen(false);
  };

  const checkIn = async (allowRepeat = false) => {
    if (!selected) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await api<{ remainingSessions?: number | null; totalSessions?: number | null }>("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: selected.id,
          mode,
          cashAmount: mode === "cash" ? Number(cashAmount.replace(/\D/g, "")) : undefined,
          allowRepeat,
        }),
      });
      const name = selected.full_name;
      const left = res.remainingSessions;
      clearSelection();
      setMessage({
        type: "ok",
        text:
          mode === "ticket"
            ? `Entrada registrada: ${name}. ${left === 0 ? "Usó su última sesión." : `Le quedan ${left} sesiones.`}`
            : `Entrada en efectivo registrada: ${name}.`,
      });
      await loadDay();
    } catch (e) {
      const err = e as Error & { code?: string; data?: { lastCheckIn?: string } };
      if (err.code === "ALREADY_CHECKED_IN") {
        setRepeatPending(true);
        setMessage({
          type: "warn",
          text: `${selected.full_name} ya registró entrada hoy a las ${time(err.data?.lastCheckIn ?? "")}.`,
        });
      } else {
        setMessage({ type: "err", text: err.message });
      }
    } finally {
      setBusy(false);
    }
  };

  const sellTicket = async () => {
    if (!selected || !salePackage) return;
    setBusy(true);
    setMessage(null);
    try {
      const t = await api<ActiveTicket>("/api/member-tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId: selected.id, packageId: salePackage, paymentMethod: saleMethod }),
      });
      setTickets((prev) => [...(prev ?? []), t].sort((a, b) => a.expiration_date.localeCompare(b.expiration_date)));
      setMode("ticket");
      setSaleOpen(false);
      setSalePackage("");
      setMessage({ type: "ok", text: `Tiquetera "${t.package_name}" vendida. Ya puedes registrar la entrada.` });
    } catch (e) {
      setMessage({ type: "err", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const checkOut = async (id: string) => {
    try {
      await api(`/api/attendance/${id}`, { method: "PATCH" });
      await loadDay();
    } catch (e) {
      setMessage({ type: "err", text: (e as Error).message });
    }
  };

  const undo = async (row: AttendanceRow) => {
    const extra = row.payment_type === "ticket" ? " y se le devolverá la sesión" : "";
    if (!window.confirm(`¿Anular la entrada de ${row.member_name ?? "este miembro"}? Se borrará el registro${extra}.`)) return;
    try {
      await api(`/api/attendance/${row.id}`, { method: "DELETE" });
      await loadDay();
      setMessage({ type: "ok", text: "Entrada anulada." });
    } catch (e) {
      setMessage({ type: "err", text: (e as Error).message });
    }
  };

  const stats = useMemo(() => {
    const ticket = rows.filter((r) => r.payment_type === "ticket").length;
    const cashRows = rows.filter((r) => r.payment_type === "cash");
    return {
      total: rows.length,
      ticket,
      cash: cashRows.length,
      cashTotal: cashRows.reduce((s, r) => s + (r.cash_amount ?? 0), 0),
      inside: rows.filter((r) => !r.check_out_time).length,
    };
  }, [rows]);

  const activeTicket = tickets?.[0];
  const canCheckIn =
    !!selected && !busy && (mode === "ticket" ? !!activeTicket : Number(cashAmount.replace(/\D/g, "")) > 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Asistencias</h1>
        <p className="text-gray-400">
          {day ? <span className="capitalize">{longDate(day)}</span> : "Registro de entradas del día"}
        </p>
      </div>

      {loadError && (
        <p className="text-sm px-4 py-3 rounded-lg border text-red-400 bg-red-500/10 border-red-500/20">{loadError}</p>
      )}

      {/* Resumen del día */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Entradas hoy", value: stats.total },
          { label: "Con tiquetera", value: stats.ticket },
          { label: "En efectivo", value: stats.cash, sub: stats.cash ? money(stats.cashTotal) : undefined },
          { label: "Sin salida marcada", value: stats.inside },
        ].map((s) => (
          <div key={s.label} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <p className="text-gray-400 text-sm">{s.label}</p>
            <p className="text-3xl font-bold text-white mt-1">{loading ? "—" : s.value}</p>
            {s.sub && <p className="text-green-400 text-sm mt-1">{s.sub}</p>}
          </div>
        ))}
      </div>

      {/* Registrar entrada */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="bg-green-500/15 p-2.5 rounded-lg">
            <CheckCircle className="w-5 h-5 text-green-500" />
          </div>
          <h2 className="text-xl font-semibold text-white">Registrar entrada</h2>
        </div>

        {!loading && members.length === 0 && (
          <p className="text-gray-400 text-sm">
            Aún no tienes miembros.{" "}
            <Link href="/members" className="text-brand-ink hover:underline">
              Agrega el primero
            </Link>{" "}
            para empezar a registrar asistencias.
          </p>
        )}

        {members.length > 0 && !selected && (
          <div className="relative max-w-xl">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Busca por nombre, email o teléfono"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-brand-ink"
            />
            {query.trim() && (
              <ul className="absolute z-10 mt-2 w-full bg-gray-800 border border-gray-700 rounded-lg overflow-hidden shadow-xl">
                {matches.length === 0 && <li className="px-4 py-3 text-sm text-gray-400">Sin resultados</li>}
                {matches.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => selectMember(m)}
                      className="w-full text-left px-4 py-3 hover:bg-gray-700 transition-colors"
                    >
                      <p className="text-white text-sm font-medium">{m.full_name}</p>
                      <p className="text-gray-400 text-xs">
                        {m.email}
                        {m.phone ? ` · ${m.phone}` : ""}
                        {m.status !== "active" ? " · inactivo" : ""}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {selected && (
          <div className="space-y-5">
            {/* Miembro seleccionado */}
            <div className="flex items-start justify-between gap-4 bg-gray-800/60 border border-gray-700 rounded-lg p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center">
                  <UserRound className="w-5 h-5 text-gray-300" />
                </div>
                <div>
                  <p className="text-white font-medium">{selected.full_name}</p>
                  <p className="text-gray-400 text-sm">{selected.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={clearSelection}
                aria-label="Cambiar miembro"
                className="text-gray-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tiquetera vigente */}
            {tickets === null ? (
              <p className="text-gray-400 text-sm">Consultando tiqueteras…</p>
            ) : activeTicket ? (
              <div className="border border-green-500/30 bg-green-500/5 rounded-lg p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-white font-medium flex items-center gap-2">
                    <Ticket className="w-4 h-4 text-green-500" />
                    {activeTicket.package_name ?? "Tiquetera"}
                  </p>
                  <p className="text-sm text-gray-300 font-mono">
                    {activeTicket.remaining_sessions} / {activeTicket.total_sessions}
                  </p>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-gray-800 overflow-hidden">
                  <div
                    className="h-full bg-green-500"
                    style={{ width: `${(activeTicket.remaining_sessions / activeTicket.total_sessions) * 100}%` }}
                  />
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  Vence el {new Date(`${activeTicket.expiration_date}T12:00:00Z`).toLocaleDateString("es-CO", { timeZone: "UTC" })}
                  {tickets.length > 1 ? ` · tiene ${tickets.length} tiqueteras vigentes, se usa la que vence primero` : ""}
                </p>
              </div>
            ) : (
              <div className="border border-amber-500/30 bg-amber-500/5 rounded-lg p-4 text-sm text-amber-300">
                No tiene una tiquetera vigente. Puedes venderle una o registrar la entrada en efectivo.
              </div>
            )}

            {/* Venta de tiquetera */}
            {tickets !== null && (
              <div>
                {!saleOpen ? (
                  <button
                    type="button"
                    onClick={() => setSaleOpen(true)}
                    className="text-sm text-brand-ink hover:text-white"
                  >
                    + Vender tiquetera
                  </button>
                ) : packages.length === 0 ? (
                  <p className="text-sm text-gray-400">
                    No tienes tiqueteras activas.{" "}
                    <Link href="/tickets" className="text-brand-ink hover:underline">
                      Crea una primero
                    </Link>
                    .
                  </p>
                ) : (
                  <div className="border border-gray-700 rounded-lg p-4 space-y-3">
                    <p className="text-white text-sm font-medium">Vender tiquetera</p>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <select
                        value={salePackage}
                        onChange={(e) => setSalePackage(e.target.value)}
                        className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-brand-ink"
                      >
                        <option value="">Elige la tiquetera…</option>
                        {packages.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} — {p.total_sessions} sesiones / {p.validity_days} días — {money(p.price)}
                          </option>
                        ))}
                      </select>
                      <select
                        value={saleMethod}
                        onChange={(e) => setSaleMethod(e.target.value)}
                        className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-brand-ink"
                      >
                        {PAYMENT_METHODS.map((m) => (
                          <option key={m.value} value={m.value}>
                            Pagó con: {m.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={sellTicket}
                        disabled={!salePackage || busy}
                        className="bg-brand hover:bg-brand-hover disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm px-4 py-2 rounded-lg font-medium"
                      >
                        Confirmar venta
                      </button>
                      <button
                        type="button"
                        onClick={() => setSaleOpen(false)}
                        className="text-gray-400 hover:text-white text-sm px-3 py-2"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Tipo de entrada */}
            <div className="flex gap-2 bg-gray-800 border border-gray-700 rounded-lg p-1 max-w-md">
              {(
                [
                  { v: "ticket", label: "Descontar sesión", Icon: Ticket },
                  { v: "cash", label: "Pago en efectivo", Icon: Banknote },
                ] as const
              ).map(({ v, label, Icon }) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setMode(v)}
                  className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    mode === v ? "bg-green-500 text-white" : "text-gray-400 hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>

            {mode === "cash" && (
              <div className="max-w-md">
                <label className="block text-sm text-gray-400 mb-1">Valor pagado</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                  <input
                    inputMode="numeric"
                    value={cashAmount}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "");
                      setCashAmount(digits ? Number(digits).toLocaleString("es-CO") : "");
                    }}
                    placeholder="10.000"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-7 pr-4 py-2.5 text-white focus:outline-none focus:border-brand-ink"
                  />
                </div>
              </div>
            )}

            {mode === "ticket" && !activeTicket && tickets !== null && (
              <p className="text-sm text-gray-400">Para descontar una sesión primero véndele una tiquetera.</p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => checkIn(false)}
                disabled={!canCheckIn}
                className="bg-green-600 hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-semibold transition-colors"
              >
                {busy ? "Registrando…" : "Registrar entrada"}
              </button>
              {repeatPending && (
                <button
                  type="button"
                  onClick={() => checkIn(true)}
                  disabled={busy}
                  className="border border-amber-500/40 text-amber-300 hover:bg-amber-500/10 px-5 py-3 rounded-lg font-medium"
                >
                  Registrar otra entrada de todas formas
                </button>
              )}
            </div>
          </div>
        )}

        {message && (
          <p
            role="status"
            className={`mt-5 text-sm px-4 py-3 rounded-lg border ${
              message.type === "ok"
                ? "text-green-400 bg-green-500/10 border-green-500/20"
                : message.type === "warn"
                  ? "text-amber-300 bg-amber-500/10 border-amber-500/20"
                  : "text-red-400 bg-red-500/10 border-red-500/20"
            }`}
          >
            {message.text}
          </p>
        )}
      </div>

      {/* Entradas del día */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-800">
          <h2 className="text-lg font-semibold text-white">Entradas de hoy</h2>
        </div>

        {loading ? (
          <p className="px-6 py-10 text-center text-gray-500">Cargando…</p>
        ) : rows.length === 0 ? (
          <p className="px-6 py-10 text-center text-gray-500">Todavía no hay entradas registradas hoy.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-800/50 text-gray-400">
                <tr>
                  <th className="text-left font-medium px-6 py-3">Miembro</th>
                  <th className="text-left font-medium px-6 py-3">Entrada</th>
                  <th className="text-left font-medium px-6 py-3">Salida</th>
                  <th className="text-left font-medium px-6 py-3">Pago</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-800/30">
                    <td className="px-6 py-3 text-white">{r.member_name ?? "Miembro eliminado"}</td>
                    <td className="px-6 py-3 text-gray-300">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-gray-500" />
                        {time(r.check_in_time)}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-gray-300">
                      {r.check_out_time ? (
                        time(r.check_out_time)
                      ) : (
                        <button
                          type="button"
                          onClick={() => checkOut(r.id)}
                          className="inline-flex items-center gap-1.5 text-gray-400 hover:text-white"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Marcar salida
                        </button>
                      )}
                    </td>
                    <td className="px-6 py-3">
                      {r.payment_type === "ticket" ? (
                        <span className="text-gray-300">
                          <Ticket className="inline w-3.5 h-3.5 mr-1.5 text-green-500" />
                          {r.package_name ?? "Tiquetera"}
                          {r.remaining_sessions != null && (
                            <span className="text-gray-500"> · quedan {r.remaining_sessions}</span>
                          )}
                        </span>
                      ) : (
                        <span className="text-gray-300">
                          <Banknote className="inline w-3.5 h-3.5 mr-1.5 text-green-500" />
                          Efectivo {r.cash_amount != null ? money(r.cash_amount) : ""}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => undo(r)}
                        title="Anular entrada"
                        aria-label="Anular entrada"
                        className="text-gray-500 hover:text-red-400 p-1"
                      >
                        <Undo2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
