import Link from "next/link";
import { notFound } from "next/navigation";
import { ModuleShell } from "../../../components/module-shell";
import { createClient } from "@/lib/supabase/server";
import { crearReparto, escogerCarta, deshacerUltimo, sortearRifa } from "./actions";

export const dynamic = "force-dynamic";

type Jug = { nombre: string; nickname: string | null };
type Insc = { jugador_id: string; puesto: string | null; jugadores: Jug | Jug[] | null };
type Item = { id: string; reparto_id: string; nombre_carta: string; numero_pick: number | null; jugador_id: string | null };
type Reparto = { id: string; nombre: string; total_items: number; orden_json: string[]; estado: string };

export default async function RepartoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: torneo } = await supabase.from("torneos").select("id, nombre, ganador_rifa").eq("id", id).maybeSingle();
  if (!torneo) notFound();

  const { data: inscRaw } = await supabase
    .from("torneo_inscripciones")
    .select("jugador_id, puesto, jugadores(nombre, nickname)")
    .eq("torneo_id", id);
  const insc = (inscRaw ?? []) as unknown as Insc[];
  const nombres = new Map<string, string>();
  for (const i of insc) {
    const j = Array.isArray(i.jugadores) ? i.jugadores[0] : i.jugadores;
    nombres.set(i.jugador_id, j ? (j.nickname ? `${j.nombre} (${j.nickname})` : j.nombre) : i.jugador_id);
  }
  const quien = (jid: string | null) => (jid ? nombres.get(jid) ?? "Jugador" : "");

  const { data: repsRaw } = await supabase.from("reparto_productos").select("*").eq("torneo_id", id).order("creado_en");
  const reps = (repsRaw ?? []) as Reparto[];
  const { data: itemsRaw } = reps.length
    ? await supabase.from("reparto_items").select("*").in("reparto_id", reps.map((r) => r.id)).order("creado_en")
    : { data: [] as Item[] };
  const items = (itemsRaw ?? []) as Item[];

  return (
    <ModuleShell title={`Reparto: ${torneo.nombre}`} description="Rifa del sobre y reparto de productos por turnos, según el puesto del torneo." badge="Torneos">
      <div className="space-y-6">
        <Link href="/torneos" className="text-sm text-cyan-400 hover:underline">← Volver a torneos</Link>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <h3 className="text-lg font-semibold text-white">Rifa del sobre</h3>
          {torneo.ganador_rifa ? (
            <p className="mt-2 text-emerald-400">Ganador: {quien(String(torneo.ganador_rifa))}</p>
          ) : (
            <form action={sortearRifa} className="mt-3">
              <input type="hidden" name="torneo_id" value={id} />
              <button className="rounded-lg bg-cyan-500 px-3 py-1.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400">
                Sortear entre {insc.length} jugadores
              </button>
            </form>
          )}
        </div>

        {reps.map((r) => {
          const lista = items.filter((i) => i.reparto_id === r.id);
          const hechos = lista.filter((i) => i.numero_pick !== null).length;
          const n = r.orden_json.length;
          const terminado = hechos >= r.total_items;
          return (
            <div key={r.id} className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-white">{r.nombre}</h3>
                  {terminado ? (
                    <p className="text-sm text-emerald-400">Reparto terminado</p>
                  ) : (
                    <p className="text-sm text-amber-400">
                      Turno de {quien(r.orden_json[hechos % n])} · pick {hechos + 1} de {r.total_items} · vuelta {Math.floor(hechos / n) + 1}
                    </p>
                  )}
                </div>
                {hechos > 0 ? (
                  <form action={deshacerUltimo}>
                    <input type="hidden" name="torneo_id" value={id} />
                    <input type="hidden" name="reparto_id" value={r.id} />
                    <button className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-500">Deshacer último pick</button>
                  </form>
                ) : null}
              </div>
              <ul className="mt-4 divide-y divide-slate-800">
                {lista.map((i) => (
                  <li key={i.id} className="flex items-center justify-between py-2 text-sm">
                    <span className="text-white">{i.nombre_carta}</span>
                    {i.numero_pick !== null ? (
                      <span className="text-emerald-400">#{i.numero_pick} → {quien(i.jugador_id)}</span>
                    ) : terminado ? null : (
                      <form action={escogerCarta}>
                        <input type="hidden" name="torneo_id" value={id} />
                        <input type="hidden" name="reparto_id" value={r.id} />
                        <input type="hidden" name="item_id" value={i.id} />
                        <button className="rounded-lg border border-slate-700 px-3 py-1 text-xs text-slate-200 hover:border-cyan-500">Escoger</button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <h3 className="text-lg font-semibold text-white">Nuevo producto a repartir</h3>
          <p className="text-sm text-slate-400">Una carta por línea. El orden de elección sale del puesto en el torneo.</p>
          <form action={crearReparto} className="mt-3 space-y-3">
            <input type="hidden" name="torneo_id" value={id} />
            <input name="nombre" required placeholder="Ej: Premium Card Collection Best Selection Vol. 6" className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            <textarea name="cartas" required rows={8} placeholder={"Carta 1\nCarta 2\nCarta 3"} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            <button className="rounded-lg bg-cyan-500 px-3 py-1.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400">Crear reparto</button>
          </form>
        </div>
      </div>
    </ModuleShell>
  );
}
