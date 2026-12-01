import { db } from '@/lib/db'
import { bad, requireAuth } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

/** ICS-файл поездки — импорт в Google Calendar / Apple Calendar / Outlook */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const trip = await db.trip.findUnique({
    where: { id },
    include: {
      visits: {
        include: { company: { select: { name: true } } },
        orderBy: [{ date: 'asc' }, { order: 'asc' }],
      },
    },
  })
  if (!trip) return bad('Поездка не найдена', 404)

  const pad = (n: number) => String(n).padStart(2, '0')
  const toIcsDate = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
  const toIcsDateTime = (d: Date) => `${toIcsDate(d)}T${pad(d.getHours())}${pad(d.getMinutes())}00`

  const stamp = new Date()
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Andromeda//Trip CRM//RU',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:АНДРОМЕДА — ${esc(trip.title)}`,
  ]

  // Поездка целиком (многодневное событие)
  lines.push(
    'BEGIN:VEVENT',
    `UID:trip-${trip.id}@andromeda`,
    `DTSTAMP:${toIcsDateTime(stamp)}`,
    `DTSTART;VALUE=DATE:${toIcsDate(new Date(trip.dateStart))}`,
    `DTEND;VALUE=DATE:${toIcsDate(new Date(new Date(trip.dateEnd).getTime() + 86400000))}`,
    `SUMMARY:${esc('🚀 ' + trip.title)}`,
    `DESCRIPTION:${esc([trip.cities, trip.goal].filter(Boolean).join(' • '))}`,
    'END:VEVENT',
  )

  // Визиты как отдельные события на день
  for (const v of trip.visits) {
    if (!v.date || v.kind !== 'visit') continue
    const d = new Date(v.date)
    const title = v.company?.name || 'Встреча'
    const time = v.timeLabel || (v.half === 'first' ? '10:00' : '15:00')
    const [hh, mm] = time.split(':').map((x) => x.padStart(2, '0'))
    const start = new Date(d)
    start.setHours(Number(hh) || 10, Number(mm) || 0, 0, 0)
    const end = new Date(start.getTime() + 90 * 60000)
    lines.push(
      'BEGIN:VEVENT',
      `UID:visit-${v.id}@andromeda`,
      `DTSTAMP:${toIcsDateTime(stamp)}`,
      `DTSTART:${toIcsDateTime(start)}`,
      `DTEND:${toIcsDateTime(end)}`,
      `SUMMARY:${esc(`🤝 ${title}${v.city ? ` (${v.city})` : ''}`)}`,
      `DESCRIPTION:${esc(v.agenda || '')}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT2H',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc('Встреча: ' + title)}`,
      'END:VALARM',
      'END:VEVENT',
    )
  }

  lines.push('END:VCALENDAR')

  const filename = encodeURIComponent(`Поездка — ${trip.title}.ics`)
  return new Response(lines.join('\r\n'), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename*=UTF-8''${filename}`,
    },
  })
}

function esc(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
}
