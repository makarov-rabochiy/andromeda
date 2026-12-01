import { db } from '@/lib/db'
import { bad, ok, parseBody, logActivity, requireAuth } from '@/lib/api-helpers'
import { buildTripReportEmail } from '@/lib/report-html'
import { buildTripPdf } from '@/lib/trip-pdf'
import { sendMail, getMailSettings } from '@/lib/mailer'

export const dynamic = 'force-dynamic'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Отправка отчёта поездки на почту (SMTP, по умолчанию mail.ru) */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const body = await parseBody<{ to?: string; subject?: string; attachPdf?: boolean; note?: string }>(req)

  const to = (body.to || '').trim()
  if (!EMAIL_RE.test(to)) return bad('Укажите корректный адрес получателя')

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

  const { html, subject: defaultSubject } = buildTripReportEmail(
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

  const subject = (body.subject || '').trim() || defaultSubject

  let finalHtml = html
  if (body.note && body.note.trim()) {
    // Личная приписка пилота — сразу под шапкой
    finalHtml = html.replace(
      '<tr><td style="padding:20px 32px 0;">',
      `<tr><td style="padding:14px 32px 0;"><div style="background:#faf8ff;border-left:3px solid #7c3aed;border-radius:6px;padding:10px 14px;font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#1f2430;white-space:pre-line;">${String(body.note).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div></td></tr><tr><td style="padding:12px 32px 0;">`,
    )
  }

  try {
    const attachments: { filename: string; content: Buffer; contentType?: string }[] = []
    if (body.attachPdf !== false) {
      const pdf = await buildTripPdf(id)
      if (pdf) attachments.push({ filename: pdf.filename, content: pdf.buffer, contentType: 'application/pdf' })
    }
    await sendMail({ to, subject, html: finalHtml, text: `Отчёт по командировке: ${trip.title}`, attachments })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Не удалось отправить письмо'
    return bad(msg, 502)
  }

  const s = await getMailSettings()
  await logActivity({
    type: 'trip',
    title: `Отчёт отправлен на ${to}`,
    detail: `с ${s.smtpUser}${attachmentsNote(body.attachPdf)}`,
    tripId: trip.id,
  })

  return ok({ sent: true, to, from: s.smtpUser })
}

function attachmentsNote(attachPdf?: boolean): string {
  return attachPdf === false ? '' : ' • PDF во вложении'
}
