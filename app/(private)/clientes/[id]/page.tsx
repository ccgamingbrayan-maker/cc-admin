import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerCliente } from "@/lib/supabase/clientes-data";
import { FotoUploader } from "./foto-uploader";

export const dynamic = "force-dynamic";

function Dato({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-white">{value ?? "—"}</dd>
    </div>
  );
}

export default async function ClientePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const idReal = decodeURIComponent(id);
  const res = await obtenerCliente(idReal);
  if (!res) notFound();
  const { cliente: c, participaciones } = res;

  return (
    <section className="space-y-6">
      <Link href="/clientes" className="text-sm text-cyan-400 hover:underline">
        ← Clientes
      </Link>

      <div className="flex items-center gap-5">
        <div>
          {c.foto_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.foto_url} alt={c.nombre} className="h-24 w-24 rounded-full object-cover" />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-slate-800 text-3xl font-bold text-cyan-400">
              {c.nombre.charAt(0).toUpperCase()}
            </div>
          )}
          {idReal.startsWith("tp:") ? null : <FotoUploader jugadorId={c.id} />}
        </div>
        <div>
          <h2 className="text-3xl font-bold text-white">{c.nombre}</h2>
          {c.nickname ? <p className="text-slate-400">{c.nickname}</p> : null}
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:grid-cols-2">
        <Dato label="Teléfono" value={c.telefono} />
        <Dato label="Email" value={c.email} />
        <Dato label="Bandai ID" value={c.bandai_id} />
        <Dato label="Notas" value={c.notas} />
      </dl>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
        <h3 className="text-lg font-semibold text-white">Torneos</h3>
        {participaciones.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">Sin torneos registrados.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-800">
            {participaciones.map((p, i) => (
              <li key={`${p.torneo_id}-${i}`} className="flex items-center justify-between py-2 text-sm">
                <span className="text-white">{p.torneo_nombre ?? p.torneo_id}</span>
                <span className="text-slate-400">
                  {p.puesto ? `Puesto ${p.puesto} · ` : ""}
                  {p.estado_pago ?? "pendiente"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
