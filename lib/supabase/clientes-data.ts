import { createClient } from "./server";

export type Cliente = {
  id: string;
  nombre: string;
  nickname: string | null;
  telefono: string | null;
  email: string | null;
  bandai_id: string | null;
  notas: string | null;
  foto_url: string | null;
};

export type Participacion = {
  torneo_id: string;
  torneo_nombre: string | null;
  fecha: string | null;
  puesto: string | null;
  estado_pago: string | null;
  monto_pagado: number | null;
};

type Fila = Record<string, unknown>;

function str(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v : null;
}

function aCliente(r: Fila, id: string): Cliente {
  return {
    id,
    nombre: str(r.nombre) ?? str(r.nickname) ?? "Sin nombre",
    nickname: str(r.nickname),
    telefono: str(r.telefono),
    email: str(r.email),
    bandai_id: str(r.bandai_id),
    notas: str(r.notas),
    foto_url: str(r.foto_url),
  };
}

function claveParticipante(r: Fila) {
  return "tp:" + encodeURIComponent((str(r.bandai_id) ?? str(r.nickname) ?? str(r.nombre) ?? "").toLowerCase());
}

export async function listarClientes(): Promise<Cliente[]> {
  const supabase = await createClient();
  const { data: jugadores } = await supabase.from("jugadores").select("*").order("nombre");
  if (jugadores && jugadores.length > 0) {
    return jugadores.map((j: Fila) => aCliente(j, String(j.id)));
  }
  const { data: parts } = await supabase.from("torneo_participantes").select("*").order("creado_en", { ascending: false });
  const vistos = new Map<string, Cliente>();
  for (const p of (parts ?? []) as Fila[]) {
    const k = claveParticipante(p);
    if (k !== "tp:" && !vistos.has(k)) vistos.set(k, aCliente(p, k));
  }
  return [...vistos.values()].sort((a, b) => a.nombre.localeCompare(b.nombre));
}

export async function obtenerCliente(id: string): Promise<{ cliente: Cliente; participaciones: Participacion[] } | null> {
  const supabase = await createClient();
  let cliente: Cliente | null = null;
  let clave = id;

  if (id.startsWith("tp:")) {
    const { data: parts } = await supabase.from("torneo_participantes").select("*");
    const m = ((parts ?? []) as Fila[]).filter((p) => claveParticipante(p) === id);
    if (m.length === 0) return null;
    cliente = aCliente(m[0], id);
  } else {
    const { data: j } = await supabase.from("jugadores").select("*").eq("id", id).maybeSingle();
    if (!j) return null;
    cliente = aCliente(j as Fila, id);
    clave = claveParticipante(j as Fila);
  }

  const { data: todos } = await supabase.from("torneo_participantes").select("*");
  const filas = ((todos ?? []) as Fila[]).filter((p) => claveParticipante(p) === clave);

  const { data: torneos } = await supabase.from("torneos").select("id,nombre,fecha");
  const mapa = new Map((torneos ?? []).map((t: Fila) => [String(t.id), t]));
  const participaciones: Participacion[] = filas.map((f) => {
    const t = mapa.get(String(f.torneo_id));
    return {
      torneo_id: String(f.torneo_id),
      torneo_nombre: t ? str(t.nombre) : null,
      fecha: t ? str(t.fecha) : null,
      puesto: str(f.puesto),
      estado_pago: str(f.estado_pago),
      monto_pagado: f.monto_pagado == null ? null : Number(f.monto_pagado),
    };
  });
  return { cliente, participaciones };
}
