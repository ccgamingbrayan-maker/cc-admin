"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function FotoUploader({ jugadorId }: { jugadorId: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [estado, setEstado] = useState<string | null>(null);
  const [subiendo, setSubiendo] = useState(false);

  async function subir(file: File) {
    setSubiendo(true);
    setEstado(null);
    const supabase = createClient();
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
    const ruta = `${jugadorId}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("fotos-jugadores").upload(ruta, file, { upsert: true });
    if (error) {
      setEstado("No se pudo subir la foto.");
      setSubiendo(false);
      return;
    }
    const { data } = supabase.storage.from("fotos-jugadores").getPublicUrl(ruta);
    const { error: err2 } = await supabase.from("jugadores").update({ foto_url: data.publicUrl }).eq("id", jugadorId);
    setSubiendo(false);
    if (err2) {
      setEstado("La foto subió pero no se pudo guardar.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-2">
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void subir(f);
        }}
      />
      <button
        type="button"
        disabled={subiendo}
        onClick={() => input.current?.click()}
        className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-500 disabled:opacity-50"
      >
        {subiendo ? "Subiendo..." : "Cambiar foto"}
      </button>
      {estado ? <p className="mt-1 text-xs text-red-400">{estado}</p> : null}
    </div>
  );
}
