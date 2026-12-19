import Link from "next/link";
import { ModuleShell } from "../components/module-shell";
import { listarClientes } from "@/lib/supabase/clientes-data";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const clientes = await listarClientes();

  return (
    <ModuleShell title="Clientes" description="" badge="Clientes">
      {clientes.length === 0 ? (
        <p className="text-sm text-slate-400">Aún no hay clientes.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {clientes.map((c) => (
            <Link
              key={c.id}
              href={`/clientes/${encodeURIComponent(c.id)}`}
              className="group flex flex-col items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 transition hover:border-cyan-500 hover:bg-slate-900"
            >
              {c.foto_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.foto_url} alt={c.nombre} className="h-20 w-20 rounded-full object-cover" />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-800 text-2xl font-bold text-cyan-400">
                  {c.nombre.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="text-center">
                <p className="font-semibold text-white group-hover:text-cyan-300">{c.nombre}</p>
                {c.nickname && c.nickname !== c.nombre ? (
                  <p className="text-xs text-slate-400">{c.nickname}</p>
                ) : null}
              </div>
            </Link>
          ))}
        </div>
      )}
    </ModuleShell>
  );
}
