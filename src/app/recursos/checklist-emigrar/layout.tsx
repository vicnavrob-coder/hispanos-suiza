import type { Metadata } from 'next'
import { buildMetadata } from '@/lib/seo'

export const metadata: Metadata = buildMetadata({
  title: "Checklist para emigrar a Suiza: 50 pasos",
  description: "La lista de lo que hay que hacer antes, durante y después de mudarte a Suiza: documentos, trabajo, vivienda, permisos y seguro. Gratis.",
  path: "/recursos/checklist-emigrar",
  keywords: ["checklist emigrar suiza", "emigrar a suiza", "mudarse a suiza", "documentos suiza", "permisos suiza"],
})

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
