// Secciones reales de las plantillas (capturas automáticas). Generado para el boceto.
import generadas from "@/data/secciones-generadas.json";

type SeccionReal = { id: string; plantilla: string; n: number; tipo: string; titulo: string; img: string; alto: number };
const BASE = [
 {
  "id": "v26-0",
  "plantilla": "Peek",
  "n": 26,
  "tipo": "Portada",
  "titulo": "Portafolio",
  "img": "/constructor-demo/secciones/v26-00.jpg",
  "alto": 900
 },
 {
  "id": "v26-1",
  "plantilla": "Peek",
  "n": 26,
  "tipo": "Sobre mí",
  "titulo": "Soy Laura, creadora UGC en la Ciudad de México. ",
  "img": "/constructor-demo/secciones/v26-01.jpg",
  "alto": 900
 },
 {
  "id": "v26-2",
  "plantilla": "Peek",
  "n": 26,
  "tipo": "Trabajos",
  "titulo": "Tarjetas que giran con tu foto",
  "img": "/constructor-demo/secciones/v26-02.jpg",
  "alto": 900
 },
 {
  "id": "v26-3",
  "plantilla": "Peek",
  "n": 26,
  "tipo": "Trabajos",
  "titulo": "Trabajos",
  "img": "/constructor-demo/secciones/v26-03.jpg",
  "alto": 900
 },
 {
  "id": "v26-4",
  "plantilla": "Peek",
  "n": 26,
  "tipo": "Precios",
  "titulo": "Pauta",
  "img": "/constructor-demo/secciones/v26-04.jpg",
  "alto": 822
 },
 {
  "id": "v26-5",
  "plantilla": "Peek",
  "n": 26,
  "tipo": "Testimonios",
  "titulo": "Testimonios",
  "img": "/constructor-demo/secciones/v26-05.jpg",
  "alto": 900
 },
 {
  "id": "v26-6",
  "plantilla": "Peek",
  "n": 26,
  "tipo": "Preguntas",
  "titulo": "Preguntas frecuentes",
  "img": "/constructor-demo/secciones/v26-06.jpg",
  "alto": 900
 },
 {
  "id": "v25-0",
  "plantilla": "Bloom",
  "n": 25,
  "tipo": "Portada",
  "titulo": "Portafolio con collage",
  "img": "/constructor-demo/secciones/v25-00.jpg",
  "alto": 900
 },
 {
  "id": "v25-1",
  "plantilla": "Bloom",
  "n": 25,
  "tipo": "Sobre mí",
  "titulo": "Frase que se revela",
  "img": "/constructor-demo/secciones/v25-01.jpg",
  "alto": 630
 },
 {
  "id": "v25-2",
  "plantilla": "Bloom",
  "n": 25,
  "tipo": "Trabajos",
  "titulo": "Mi trabajo",
  "img": "/constructor-demo/secciones/v25-02.jpg",
  "alto": 576
 },
 {
  "id": "v25-3",
  "plantilla": "Bloom",
  "n": 25,
  "tipo": "Marcas",
  "titulo": "Marcas con las que he colaborado",
  "img": "/constructor-demo/secciones/v25-03.jpg",
  "alto": 500
 },
 {
  "id": "v25-4",
  "plantilla": "Bloom",
  "n": 25,
  "tipo": "Nichos",
  "titulo": "Nichos",
  "img": "/constructor-demo/secciones/v25-04.jpg",
  "alto": 500
 },
 {
  "id": "v25-5",
  "plantilla": "Bloom",
  "n": 25,
  "tipo": "Testimonios",
  "titulo": "Lo que dicen sobre mí",
  "img": "/constructor-demo/secciones/v25-05.jpg",
  "alto": 500
 },
 {
  "id": "v25-6",
  "plantilla": "Bloom",
  "n": 25,
  "tipo": "Contacto",
  "titulo": "Hagamos algo juntos",
  "img": "/constructor-demo/secciones/v25-06.jpg",
  "alto": 889
 },
 {
  "id": "v19-0",
  "plantilla": "Coral",
  "n": 19,
  "tipo": "Portada",
  "titulo": "Historias que se viven",
  "img": "/constructor-demo/secciones/v19-00.jpg",
  "alto": 900
 },
 {
  "id": "v19-1",
  "plantilla": "Coral",
  "n": 19,
  "tipo": "Sobre mí",
  "titulo": "Hola, soy Carolina",
  "img": "/constructor-demo/secciones/v19-01.jpg",
  "alto": 797
 },
 {
  "id": "v19-2",
  "plantilla": "Coral",
  "n": 19,
  "tipo": "Marcas",
  "titulo": "Marcas que ya grabaron conmigo",
  "img": "/constructor-demo/secciones/v19-02.jpg",
  "alto": 887
 },
 {
  "id": "v19-3",
  "plantilla": "Coral",
  "n": 19,
  "tipo": "Trabajos",
  "titulo": "Videos que se ven hasta el final",
  "img": "/constructor-demo/secciones/v19-03.jpg",
  "alto": 900
 },
 {
  "id": "v19-4",
  "plantilla": "Coral",
  "n": 19,
  "tipo": "Llamado",
  "titulo": "¿Grabamos la historia de tu marca?",
  "img": "/constructor-demo/secciones/v19-04.jpg",
  "alto": 471
 },
 {
  "id": "v19-5",
  "plantilla": "Coral",
  "n": 19,
  "tipo": "Nichos",
  "titulo": "Donde mejor me muevo",
  "img": "/constructor-demo/secciones/v19-05.jpg",
  "alto": 900
 },
 {
  "id": "v19-6",
  "plantilla": "Coral",
  "n": 19,
  "tipo": "Testimonios",
  "titulo": "Lo que cuentan las marcas",
  "img": "/constructor-demo/secciones/v19-06.jpg",
  "alto": 900
 },
 {
  "id": "v19-7",
  "plantilla": "Coral",
  "n": 19,
  "tipo": "Contacto",
  "titulo": "Cuéntame tu idea",
  "img": "/constructor-demo/secciones/v19-07.jpg",
  "alto": 798
 },
 {
  "id": "v21-0",
  "plantilla": "Golden",
  "n": 21,
  "tipo": "Portada",
  "titulo": "Laura",
  "img": "/constructor-demo/secciones/v21-00.jpg",
  "alto": 900
 },
 {
  "id": "v21-1",
  "plantilla": "Golden",
  "n": 21,
  "tipo": "Sobre mí",
  "titulo": "Una colección de historias reales",
  "img": "/constructor-demo/secciones/v21-01.jpg",
  "alto": 900
 },
 {
  "id": "v21-2",
  "plantilla": "Golden",
  "n": 21,
  "tipo": "Trabajos",
  "titulo": "Tres videos con nombre",
  "img": "/constructor-demo/secciones/v21-02.jpg",
  "alto": 900
 },
 {
  "id": "v21-3",
  "plantilla": "Golden",
  "n": 21,
  "tipo": "Marcas",
  "titulo": "Marcas que ya confiaron en mí",
  "img": "/constructor-demo/secciones/v21-03.jpg",
  "alto": 786
 },
 {
  "id": "v21-4",
  "plantilla": "Golden",
  "n": 21,
  "tipo": "Nichos",
  "titulo": "Los mundos donde mejor me muevo",
  "img": "/constructor-demo/secciones/v21-04.jpg",
  "alto": 900
 },
 {
  "id": "v21-5",
  "plantilla": "Golden",
  "n": 21,
  "tipo": "Llamado",
  "titulo": "¿Contamos juntas la historia de tu marca?",
  "img": "/constructor-demo/secciones/v21-05.jpg",
  "alto": 900
 },
 {
  "id": "v21-6",
  "plantilla": "Golden",
  "n": 21,
  "tipo": "Testimonios",
  "titulo": "Lo que cuentan quienes ya trabajaron conmigo",
  "img": "/constructor-demo/secciones/v21-06.jpg",
  "alto": 665
 },
 {
  "id": "v21-7",
  "plantilla": "Golden",
  "n": 21,
  "tipo": "Contacto",
  "titulo": "Cuéntame tu idea",
  "img": "/constructor-demo/secciones/v21-07.jpg",
  "alto": 891
 },
 {
  "id": "v23-0",
  "plantilla": "Studio",
  "n": 23,
  "tipo": "Portada",
  "titulo": "Diana UGC",
  "img": "/constructor-demo/secciones/v23-00.jpg",
  "alto": 500
 },
 {
  "id": "v23-1",
  "plantilla": "Studio",
  "n": 23,
  "tipo": "Trabajos",
  "titulo": "Piezas listas para publicar",
  "img": "/constructor-demo/secciones/v23-01.jpg",
  "alto": 500
 },
 {
  "id": "v23-2",
  "plantilla": "Studio",
  "n": 23,
  "tipo": "Sobre mí",
  "titulo": "Hola, soy Diana",
  "img": "/constructor-demo/secciones/v23-02.jpg",
  "alto": 900
 },
 {
  "id": "v23-3",
  "plantilla": "Studio",
  "n": 23,
  "tipo": "Llamado",
  "titulo": "Contenido que se siente real",
  "img": "/constructor-demo/secciones/v23-03.jpg",
  "alto": 828
 },
 {
  "id": "v23-4",
  "plantilla": "Studio",
  "n": 23,
  "tipo": "Marcas",
  "titulo": "Marcas con las quehe colaborado",
  "img": "/constructor-demo/secciones/v23-04.jpg",
  "alto": 839
 },
 {
  "id": "v23-5",
  "plantilla": "Studio",
  "n": 23,
  "tipo": "Nichos",
  "titulo": "Donde mejor cuento historias",
  "img": "/constructor-demo/secciones/v23-05.jpg",
  "alto": 900
 },
 {
  "id": "v23-6",
  "plantilla": "Studio",
  "n": 23,
  "tipo": "Testimonios",
  "titulo": "Lo que dicen las marcas",
  "img": "/constructor-demo/secciones/v23-06.jpg",
  "alto": 858
 },
 {
  "id": "v23-7",
  "plantilla": "Studio",
  "n": 23,
  "tipo": "Contacto",
  "titulo": "Hagamos algo juntos",
  "img": "/constructor-demo/secciones/v23-07.jpg",
  "alto": 609
 },
 {
  "id": "v23-8",
  "plantilla": "Studio",
  "n": 23,
  "tipo": "Contacto",
  "titulo": "Footer con contacto",
  "img": "/constructor-demo/secciones/v23-08.jpg",
  "alto": 739
 }
]; 

// Las demás plantillas, partidas con scripts/capturar-secciones.mjs (src/data/secciones-generadas.json).
export const SECCIONES_REALES: SeccionReal[] = [
  ...(BASE as unknown as SeccionReal[]),
  ...(generadas as (SeccionReal & { selector: string })[]).map(({ selector: _s, ...r }) => r),
];
/** Dónde está cada sección generada dentro de su plantilla (para verla en vivo), por número de plantilla. */
export const SELECTORES_GENERADOS: Record<string, string[]> = (generadas as { n: number; id: string; selector: string }[]).reduce((acc, g) => {
  const k = String(g.n);
  const i = Number(g.id.split("-")[1]);
  (acc[k] ??= [])[i] = g.selector;
  return acc;
}, {} as Record<string, string[]>);
