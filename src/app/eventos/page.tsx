import { getEventos } from "@/lib/eventos";
import { BASE_URL } from "@/lib/seo";
import EventosCliente from "./EventosCliente";

export const revalidate = 3600;

export default async function EventosPage() {
  const { eventos } = await getEventos();

  // Datos estructurados de cada evento (Google puede mostrarlos como resultado enriquecido)
  const schema = {
    "@context": "https://schema.org",
    "@graph": eventos.map((e) => ({
      "@type": "Event",
      name: e.titulo,
      description: e.descripcion,
      startDate: e.fecha,
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: { "@type": "Place", name: e.ciudad, address: { "@type": "PostalAddress", addressLocality: e.ciudad, addressRegion: e.canton, addressCountry: "CH" } },
      image: e.imagen?.startsWith("/") ? `${BASE_URL}${e.imagen}` : e.imagen,
      url: e.link,
      ...(/gratis|gratuit|free/i.test(e.precio ?? "") ? { isAccessibleForFree: true } : {}),
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <EventosCliente iniciales={eventos} />
    </>
  );
}
