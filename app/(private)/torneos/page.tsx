import Link from "next/link";
import { ModuleShell } from "../components/module-shell";
import { createClient } from "@/lib/supabase/server";
import { marcarPagado, marcarTodosPagados, eliminarTorneo } from "./actions";
import { DeleteTorneoButton } from "./delete-button";

export const dynamic = "force-dynamic";

type Fila = Record<string, unknown>;

const cop = (n: number) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(n);

export default async function TorneosPage() {
  const supabase = await createClient();
  const { data: torneos } = await supabase.from("torneos").select("*").order("fecha", { ascending: false });
  const { data: parts } = await supabase.from("torneo_participantes").select("*").order("nombre");

  return (
    <ModuleShell title="Torneos" description="Cobro al final del torneo." badge="Torneos">
      <div className="space-y-6">
        {((torneos ?? []) as Fila[]).map((t) => {
          const id = String(t.id);
          const costo = Number(t.costo_inscripcion ?? 0);
          const lista = ((parts ?? []) as Fila[]).filter((p) => String(p.torneo_id) === id);
          const pendientes = lista.filter((p) => p.estado_pago !== "pagado");
          return (
            <div key={id} className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-white">{String(t.nombre ?? id)}</h3>
                  <p className="text-sm text-slate-400">
                    Inscripción {cop(costo)} · Pozo {cop(Number(t.pozo_premios ?? 0))} · Por cobrar {cop(pendientes.length * costo)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/torneos/${id}/reparto`} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm font-semibold text-slate-200 hover:border-cyan-500">
                    Reparto y rifa
                  </Link>
                  {pendientes.length > 0 ? (
                    <form action={marcarTodosPagados}>
                      <input type="hidden" name="torneo_id" value={id} />
                      <input type="hidden" name="costo" value={costo} />
                      <button className="rounded-lg bg-cyan-500 px-3 py-1.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400">
                        Marcar todos pagados
                      </button>
                    </form>
                  ) : null}
                  <form action={eliminarTorneo}>
                    <input type="hidden" name="torneo_id" value={id} />
                    <DeleteTorneoButton nombre={String(t.nombre ?? id)} />
                  </form>
                </div>
              </div>

              <ul className="mt-4 divide-y divide-slate-800">
                {lista.map((p) => {
                  const pagado = p.estado_pago === "pagado";
                  return (
                    <li key={String(p.id)} className="flex items-center justify-between py-2 text-sm">
                      <span className="text-white">{String(p.nombre ?? p.nickname ?? "Sin nombre")}</span>
                      {pagado ? (
                        <span className="text-emerald-400">Pagado</span>
                      ) : (
                        <form action={marcarPagado} className="flex items-center gap-3">
                          <span className="text-amber-400">Pendiente</span>
                          <input type="hidden" name="participante_id" value={String(p.id)} />
                          <input type="hidden" name="costo" value={costo} />
                          <button className="rounded-lg border border-slate-700 px-3 py-1 text-xs text-slate-200 hover:border-cyan-500">
                            Marcar pagado
                          </button>
                        </form>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </ModuleShell>
  );
}
