// src/pages/account/MyRegistrations.jsx
// Námskeiðsskráningar iðkenda sem notandinn er forráðamaður fyrir.
import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { listMyRegistrations } from "../../api/account.js";

function Badge({ children, tone = "default" }) {
  const tones = {
    default: "text-zinc-700",
    paid: "text-emerald-700 border-emerald-200 bg-emerald-50",
    pending: "text-amber-700 border-amber-200 bg-amber-50",
    cancelled: "text-zinc-500",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border bg-white px-2.5 py-1 text-xs font-semibold ${
        tones[tone] || tones.default
      }`}
    >
      {children}
    </span>
  );
}

function tonefor(status) {
  const s = String(status || "").toLowerCase();
  if (s === "paid") return "paid";
  if (s === "cancelled" || s === "canceled") return "cancelled";
  return "pending";
}

function label(status) {
  const s = String(status || "").toLowerCase();
  if (s === "paid") return "Greitt";
  if (s === "pending") return "Bíður greiðslu";
  if (s === "cancelled" || s === "canceled") return "Afturkallað";
  return status || "Óþekkt";
}

function formatPrice(value) {
  const n = Number(value || 0);
  if (!n) return "—";
  return `${n.toLocaleString("is-IS")} kr.`;
}

function formatDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("is-IS", { day: "numeric", month: "long", year: "numeric" });
}

export default function MyRegistrations() {
  const { clubSlug } = useParams();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;

    async function run() {
      setLoading(true);
      setErr("");
      try {
        const res = await listMyRegistrations(clubSlug);
        if (!alive) return;
        setRows(Array.isArray(res?.registrations) ? res.registrations : []);
      } catch (e) {
        if (!alive) return;
        setErr(e?.message || "Tókst ekki að sækja skráningar");
        setRows([]);
      } finally {
        if (alive) setLoading(false);
      }
    }

    run();
    return () => {
      alive = false;
    };
  }, [clubSlug]);

  // Hópað eftir iðkanda, því foreldri hugsar um þetta sem "hvað er barnið mitt í".
  const groups = useMemo(() => {
    const byAthlete = new Map();

    for (const r of rows) {
      const key = r.athlete_id;
      const name = [r.athlete_first_name, r.athlete_last_name].filter(Boolean).join(" ") || "Iðkandi";

      if (!byAthlete.has(key)) byAthlete.set(key, { id: key, name, items: [] });
      byAthlete.get(key).items.push(r);
    }

    return [...byAthlete.values()];
  }, [rows]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Námskeið</h1>
          <p className="mt-1 text-sm text-gray-600">
            Námskeið sem iðkendur á þinni forsjá eru skráðir á.
          </p>
        </div>
        <Link
          to={`/c/${clubSlug}/account`}
          className="shrink-0 text-sm font-semibold text-zinc-700 hover:underline"
        >
          Mitt svæði
        </Link>
      </div>

      {loading && <div className="rounded-2xl border bg-white p-6 text-gray-600">Sæki skráningar…</div>}

      {!loading && err && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800">{err}</div>
      )}

      {!loading && !err && groups.length === 0 && (
        <div className="rounded-2xl border bg-white p-6">
          <div className="font-semibold text-zinc-900">Engar skráningar ennþá</div>
          <p className="mt-1 text-sm text-gray-600">
            Þegar þú skráir iðkanda á námskeið birtist það hér. Ef þú átt skráningu sem sést ekki
            getur verið að hún hafi verið gerð með öðru netfangi.
          </p>
          <Link
            to={`/c/${clubSlug}/account/athletes`}
            className="mt-4 inline-block text-sm font-semibold text-zinc-900 hover:underline"
          >
            Skoða iðkendur
          </Link>
        </div>
      )}

      {!loading && !err && groups.length > 0 && (
        <div className="space-y-6">
          {groups.map((g) => (
            <div key={g.id} className="rounded-2xl border bg-white shadow-sm">
              <div className="border-b px-6 py-4">
                <div className="font-bold text-zinc-900">{g.name}</div>
                <div className="text-sm text-gray-600">
                  {g.items.length === 1 ? "1 skráning" : `${g.items.length} skráningar`}
                </div>
              </div>

              <ul className="divide-y">
                {g.items.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 px-6 py-4">
                    <div className="min-w-0">
                      <div className="font-semibold text-zinc-900">
                        {r.course_title || "Námskeið"}
                      </div>
                      <div className="mt-1 text-sm text-gray-600">
                        {formatPrice(r.course_price)}
                        {formatDate(r.created_at) ? ` · skráð ${formatDate(r.created_at)}` : ""}
                      </div>
                    </div>
                    <Badge tone={tonefor(r.payment_status || r.status)}>
                      {label(r.payment_status || r.status)}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
