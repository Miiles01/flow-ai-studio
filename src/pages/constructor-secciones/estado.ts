/*
  Control de las secciones wireframe (lo lleva el boceto, no quien diseña).
  Estados:
    propuesta  → recién hecha; todavía no la aprueba Manuel. (Toda sección nueva empieza aquí.)
    aprobada   → Manuel la aprobó; lista para pasar a producción.
    publicada  → ya la ven los usuarios en miiles.app.
    descartada → no va; se guarda solo como referencia.
  Una sección que no aparece aquí cuenta como «propuesta».
  Hoy (2026-12-14) todas son propuestas: ninguna está aprobada ni publicada.
*/
export type EstadoSeccion = "propuesta" | "aprobada" | "publicada" | "descartada";

export const ESTADOS: Record<string, { estado: EstadoSeccion; desde: string; nota?: string }> = {
  "w-ejemplo-portada": { estado: "propuesta", desde: "2026-12-14", nota: "Ejemplo del kit para copiar." },
  "w-portada-donde-scroll": { estado: "propuesta", desde: "2026-12-14", nota: "Primera animada con scroll (referencia: video de Norton Museum)." },
};

export const estadoDe = (id: string): EstadoSeccion => ESTADOS[id]?.estado ?? "propuesta";

/**
 * En el boceto se ven todas para poder revisarlas. Al subirlo a producción, pon esto en true:
 * los usuarios solo verán las secciones «publicada».
 */
export const SOLO_PUBLICADAS = false;
