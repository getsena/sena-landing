import type { Metadata } from 'next'
import { RecuperaPage } from '@/ui/recupera/RecuperaPage'

export const metadata: Metadata = {
  title: 'Recupera tu Cartera Vencida — Pagas Solo si Recuperamos | Sena',
  description:
    'Recuperamos las facturas que tu empresa no pudo cobrar, cuidando la relación donde se puede. Pagas 15% de lo recuperado, sin costo fijo ni ticket mínimo.',
  keywords:
    'recuperar cartera vencida, cobranza contingente, empresa de cobranza b2b, recuperar facturas impagas, cobranza sin costo fijo, publicacion dicom chile',
  robots: { index: true, follow: true },
  alternates: { canonical: 'https://www.somossena.com/recupera' },
  openGraph: {
    title: 'Recupera tu Cartera Vencida — Pagas Solo si Recuperamos | Sena',
    description:
      'Recuperamos las facturas que ya no pudiste cobrar, cuidando la relación donde todavía se puede. Pagas 15% solo sobre lo recuperado.',
    url: 'https://www.somossena.com/recupera',
    type: 'website',
    images: ['https://www.somossena.com/sena-crm-lite.jpg'],
    siteName: 'Sena',
    locale: 'es_CL',
  },
}

const SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Service',
      name: 'Sena Recupera',
      description:
        'Servicio de cobranza B2B en Chile y Perú: recuperamos tu cartera vencida, sin costo fijo y pagas solo si recuperamos (15% de lo recuperado). Incluye publicación en DICOM cuando corresponde.',
      url: 'https://www.somossena.com/recupera',
      areaServed: ['CL', 'PE'],
      provider: { '@type': 'Organization', name: 'Sena', url: 'https://www.somossena.com' },
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: '¿Cuánto toma ver resultados?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Primeros contactos en 48-72h. Acuerdos típicamente en 2 semanas.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Qué pasa si no recuperan nada?',
          acceptedAnswer: { '@type': 'Answer', text: 'No pagas nada. Solo pagas si recuperamos tu dinero.' },
        },
        {
          '@type': 'Question',
          name: '¿Trabajan solo cartera vencida?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Sí, cartera +60 días vencida. Para cobranza preventiva, usa la plataforma Sena.',
          },
        },
        {
          '@type': 'Question',
          name: '¿En qué países operan?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Recupera opera en Chile y Perú.',
          },
        },
      ],
    },
  ],
}

const Page = () => (
  <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SCHEMA) }} />
    <RecuperaPage />
  </>
)

export default Page
