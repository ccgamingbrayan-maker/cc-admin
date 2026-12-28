"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const numPuesto = (p: unknown) => {
  const m = String(p ?? "").match(/\d+/);
  return m ? Number(m[0]) : 9999;
};

const ruta = (torneoId: string) => `/torneos/${torneoId}/reparto`;

export async function crearReparto(formData: FormData) {
  const torneoId = String(formData.get("torneo_id") ?? "");
  const nombre = String(formData.get("nombre") ?? "").trim();
  const cartas = String(formData.get("cartas") ?? "")
    .split("\n")
    .map((c) => c.trim())
    .filter(Boolean);
  if (!torneoId || !nombre || cartas.length === 0) return;

  const supabase = await createClient();
  const { data: insc, error: e1 } = await supabase
    .from("torneo_inscripciones")
    .select("jugador_id, puesto, puntos")
    .eq("torneo_id", torneoId);
  if (e1) throw new Error(`No se pudieron leer las inscripciones: ${e1.message}`);

  const orden = [...(insc ?? [])]
    .sort((a, b) => numPuesto(a.puesto) - numPuesto(b.puesto) || (b.puntos ?? 0) - (a.puntos ?? 0))
    .map((i) => i.jugador_id as string);
  if (orden.length === 0) throw new Error("El torneo no tiene jugadores inscritos.");

  const { data: rep, error: e2 } = await supabase
    .from("reparto_productos")
    .insert({ torneo_id: torneoId, nombre, total_items: cartas.length, orden_json: orden, estado: "en_curso" })
    .select("id")
    .single();
  if (e2 || !rep) throw new Error(`No se pudo crear el reparto: ${e2?.message ?? "sin respuesta"}`);

  const { error: e3 } = await supabase
    .from("reparto_items")
    .insert(cartas.map((nombre_carta) => ({ reparto_id: rep.id, nombre_carta })));
  if (e3) throw new Error(`No se pudieron crear las cartas: ${e3.message}`);

  revalidatePath(ruta(torneoId));
}

export async function escogerCarta(formData: FormData) {
  const torneoId = String(formData.get("torneo_id") ?? "");
  const repartoId = String(formData.get("reparto_id") ?? "");
  const itemId = String(formData.get("item_id") ?? "");
  if (!torneoId || !repartoId || !itemId) return;

  const supabase = await createClient();
  const { data: rep } = await supabase
    .from("reparto_productos")
    .select("orden_json, total_items")
    .eq("id", repartoId)
    .single();
  if (!rep) throw new Error("Reparto no encontrado.");
  const orden = rep.orden_json as string[];

  const { data: hechos } = await supabase
    .from("reparto_items")
    .select("id")
    .eq("reparto_id", repartoId)
    .not("numero_pick", "is", null);
  const k = (hechos ?? []).length;
  if (k >= rep.total_items) return;

  const { data: upd, error } = await supabase
    .from("reparto_items")
    .update({ jugador_id: orden[k % orden.length], numero_pick: k + 1, escogida_en: new Date().toISOString() })
    .eq("id", itemId)
    .eq("reparto_id", repartoId)
    .is("numero_pick", null)
    .select("id");
  if (error) throw new Error(`No se pudo asignar la carta: ${error.message}`);
  if (!upd || upd.length === 0) throw new Error("Esa carta ya fue escogida o no tienes permisos (es_admin()).");

  if (k + 1 >= rep.total_items) {
    await supabase.from("reparto_productos").update({ estado: "terminado" }).eq("id", repartoId);
  }
  revalidatePath(ruta(torneoId));
}

export async function deshacerUltimo(formData: FormData) {
  const torneoId = String(formData.get("torneo_id") ?? "");
  const repartoId = String(formData.get("reparto_id") ?? "");
  if (!torneoId || !repartoId) return;

  const supabase = await createClient();
  const { data: ult } = await supabase
    .from("reparto_items")
    .select("id")
    .eq("reparto_id", repartoId)
    .not("numero_pick", "is", null)
    .order("numero_pick", { ascending: false })
    .limit(1);
  if (!ult || ult.length === 0) return;

  const { error } = await supabase
    .from("reparto_items")
    .update({ jugador_id: null, numero_pick: null, escogida_en: null })
    .eq("id", ult[0].id);
  if (error) throw new Error(`No se pudo deshacer: ${error.message}`);
  await supabase.from("reparto_productos").update({ estado: "en_curso" }).eq("id", repartoId);
  revalidatePath(ruta(torneoId));
}

export async function sortearRifa(formData: FormData) {
  const torneoId = String(formData.get("torneo_id") ?? "");
  if (!torneoId) return;

  const supabase = await createClient();
  const { data: t } = await supabase.from("torneos").select("ganador_rifa").eq("id", torneoId).single();
  if (t?.ganador_rifa) throw new Error("La rifa de este torneo ya fue sorteada.");

  const { data: insc } = await supabase.from("torneo_inscripciones").select("jugador_id").eq("torneo_id", torneoId);
  const lista = insc ?? [];
  if (lista.length === 0) throw new Error("No hay jugadores inscritos para la rifa.");

  const ganador = lista[randomInt(lista.length)].jugador_id as string;
  const { data: upd, error } = await supabase
    .from("torneos")
    .update({ ganador_rifa: ganador })
    .eq("id", torneoId)
    .is("ganador_rifa", null)
    .select("id");
  if (error) throw new Error(`No se pudo guardar la rifa: ${error.message}`);
  if (!upd || upd.length === 0) throw new Error("No se guardó la rifa (permisos es_admin() o ya sorteada).");
  revalidatePath(ruta(torneoId));
}
