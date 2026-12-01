import { db } from '@/lib/db'
import { bad, ok, requireAuth } from '@/lib/api-helpers'
import { buildTripReportEmail } from '@/lib/report-html'

export const dynamic = 'force-dynamic'

/** HTML отчёта поездки — для предпросмотра в диалоге отправки */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const trip = await db.trip.findUnique({
    where: { id },
    include: {
      visits: {
        include: { company: { select: { id: true, name: true, city: true } } },
        orderBy: [{ date: 'asc' }, { order: 'asc' }],
      },
      finance: true,
    },
  })
  if (!trip) return bad('Поездка не найдена', 404)

  const contactIds = new Set<string>()
  for (const v of trip.visits) {
    try {
      for (const cid of JSON.parse(v.contactIds || '[]') as string[]) contactIds.add(cid)
    } catch { /* ignore */ }
  }
  const contacts = contactIds.size
    ? await db.contact.findMany({ where: { id: { in: Array.from(contactIds) } } })
    : []
  const contactMap = new Map(contacts.map((c) => [c.id, c]))

  const { html, subject } = buildTripReportEmail(
    {
      title: trip.title,
      cities: trip.cities,
      dateStart: trip.dateStart,
      dateEnd: trip.dateEnd,
      goal: trip.goal,
      status: trip.status,
      received: trip.received,
    },
    trip.visits.map((v) => {
      let contactNames = ''
      try {
        const ids = JSON.parse(v.contactIds || '[]') as string[]
        contactNames = ids.map((cid) => contactMap.get(cid)).filter(Boolean).map((c) => `${c!.name}${c!.position ? ` (${c!.position})` : ''}`).join('; ')
      } catch { /* ignore */ }
      return {
        city: v.city,
        contactNames,
        date: v.date,
        half: v.half,
        timeLabel: v.timeLabel,
        kind: v.kind,
        roadLabel: v.roadLabel,
        agenda: v.agenda,
        outcome: v.outcome,
        status: v.status,
        nextStep: v.nextStep,
        companyName: v.company?.name || null,
        companyCity: v.company?.city || null,
      }
    }),
    trip.finance.map((f) => ({ category: f.category, name: f.name, amount: f.amount, isPlanned: f.isPlanned })),
  )

  return ok({ html, subject })
}
