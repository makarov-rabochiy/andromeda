import { ok, bad, parseBody, requireAuth } from '@/lib/api-helpers'
import { getMailSettingsPublic, saveMailSettings, MAIL_DEFAULTS } from '@/lib/mailer'

export const dynamic = 'force-dynamic'

/** Настройки связи: SMTP (mail.ru и др.), подпись, адрес по умолчанию */
export async function GET() {
  const denied = await requireAuth()
  if (denied) return denied
  const settings = await getMailSettingsPublic()
  return ok({ settings, defaults: { smtpHost: MAIL_DEFAULTS.smtpHost, smtpPort: MAIL_DEFAULTS.smtpPort } })
}

export async function PUT(req: Request) {
  const denied = await requireAuth()
  if (denied) return denied
  const body = await parseBody<{
    smtpHost?: string
    smtpPort?: number
    smtpSecure?: boolean
    smtpUser?: string
    smtpPass?: string
    fromName?: string
    defaultTo?: string
  }>(req)

  if (body.smtpHost !== undefined && !body.smtpHost.trim()) return bad('SMTP-хост не может быть пустым')
  if (body.smtpPort !== undefined && (Number(body.smtpPort) < 1 || Number(body.smtpPort) > 65535)) return bad('Некорректный порт')
  if (body.smtpUser !== undefined && body.smtpUser && !body.smtpUser.includes('@')) return bad('Логин должен быть email-адресом')
  if (body.defaultTo !== undefined && body.defaultTo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.defaultTo)) return bad('Некорректный адрес получателя')

  await saveMailSettings(body)
  const settings = await getMailSettingsPublic()
  return ok({ settings })
}
