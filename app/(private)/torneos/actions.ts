"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function marcarPagado(formData: FormData) {
  const participanteId = String(formData.get("participante_id") ?? "");
  const costo = Number(formData.get("costo") ?? 0);
  if (!participanteId) return;
  const supabase = await createClient();
  await supabase.from("torneo_participantes").update({ estado_pago: "pagado", monto_pagado: costo }).eq("id", participanteId);
  revalidatePath("/torneos");
}

export async function marcarTodosPagados(formData: FormData) {
  const torneoId = String(formData.get("torneo_id") ?? "");
  const costo = Number(formData.get("costo") ?? 0);
  if (!torneoId) return;
  const supabase = await createClient();
  await supabase
    .from("torneo_participantes")
    .update({ estado_pago: "pagado", monto_pagado: costo })
    .eq("torneo_id", torneoId)
    .neq("estado_pago", "pagado");
  revalidatePath("/torneos");
}
