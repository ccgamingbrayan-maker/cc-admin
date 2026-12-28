"use client";

export function DeleteTorneoButton({ nombre }: { nombre: string }) {
  return (
    <button
      type="submit"
      onClick={(e) => {
        if (!confirm(`¿Eliminar el torneo "${nombre}"? Se borrarán también sus participantes e inscripciones.`)) {
          e.preventDefault();
        }
      }}
      className="rounded-lg border border-red-500/60 px-3 py-1.5 text-sm font-semibold text-red-400 hover:bg-red-500/10"
    >
      Eliminar torneo
    </button>
  );
}
