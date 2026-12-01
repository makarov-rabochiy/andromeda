import { buildTripPdf } from '@/lib/trip-pdf'
import { bad, requireAuth } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const result = await buildTripPdf(id)
  if (!result) return bad('Поездка не найдена', 404)

  const filename = encodeURIComponent(result.filename)
  return new Response(new Uint8Array(result.buffer), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename*=UTF-8''${filename}`,
    },
  })
}
