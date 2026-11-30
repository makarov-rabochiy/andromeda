import nodemailer from 'nodemailer'
import type { Transporter } from 'nodemailer'
import { db } from '@/lib/db'

/* ===== Настройки почты (SMTP, по умолчанию — mail.ru) ===== */

export interface MailSettings {
  smtpHost: string
  smtpPort: number
  smtpSecure: boolean
  smtpUser: string
  smtpPass: string
  fromName: string
  defaultTo: string
}

export const MAIL_DEFAULTS: MailSettings = {
  smtpHost: 'smtp.mail.ru',
  smtpPort: 465,
  smtpSecure: true,
  smtpUser: '',
  smtpPass: '',
  fromName: 'АНДРОМЕДА',
  defaultTo: '',
}

export async function getMailSettings(): Promise<MailSettings> {
  const rows = await db.setting.findMany({
    where: { key: { in: ['smtp.host', 'smtp.port', 'smtp.secure', 'smtp.user', 'smtp.pass', 'mail.fromName', 'mail.defaultTo'] } },
  })
  const map = new Map(rows.map((r) => [r.key, r.value]))
  return {
    smtpHost: map.get('smtp.host') || MAIL_DEFAULTS.smtpHost,
    smtpPort: Number(map.get('smtp.port')) || MAIL_DEFAULTS.smtpPort,
    smtpSecure: map.get('smtp.secure') !== 'false',
    smtpUser: map.get('smtp.user') || '',
    smtpPass: map.get('smtp.pass') || '',
    fromName: map.get('mail.fromName') || MAIL_DEFAULTS.fromName,
    defaultTo: map.get('mail.defaultTo') || '',
  }
}

export async function saveMailSettings(patch: Partial<MailSettings>) {
  const entries: [string, string][] = []
  if (patch.smtpHost !== undefined) entries.push(['smtp.host', patch.smtpHost.trim()])
  if (patch.smtpPort !== undefined) entries.push(['smtp.port', String(patch.smtpPort)])
  if (patch.smtpSecure !== undefined) entries.push(['smtp.secure', patch.smtpSecure ? 'true' : 'false'])
  if (patch.smtpUser !== undefined) entries.push(['smtp.user', patch.smtpUser.trim()])
  if (patch.smtpPass !== undefined && patch.smtpPass !== '') entries.push(['smtp.pass', patch.smtpPass])
  if (patch.fromName !== undefined) entries.push(['mail.fromName', patch.fromName.trim()])
  if (patch.defaultTo !== undefined) entries.push(['mail.defaultTo', patch.defaultTo.trim()])
  for (const [key, value] of entries) {
    await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } })
  }
}

/** Публичное представление: пароль не отдаём, только факт его наличия */
export async function getMailSettingsPublic() {
  const s = await getMailSettings()
  return {
    smtpHost: s.smtpHost,
    smtpPort: s.smtpPort,
    smtpSecure: s.smtpSecure,
    smtpUser: s.smtpUser,
    hasPassword: Boolean(s.smtpPass),
    fromName: s.fromName,
    defaultTo: s.defaultTo,
  }
}

let cachedTransport: { key: string; transporter: Transporter } | null = null

export async function getTransport(): Promise<Transporter> {
  const s = await getMailSettings()
  if (!s.smtpUser || !s.smtpPass) {
    throw new Error('Почта не настроена: укажите логин и пароль приложения в Настройках → Связь')
  }
  const key = `${s.smtpHost}|${s.smtpPort}|${s.smtpUser}|${s.smtpPass}`
  if (cachedTransport && cachedTransport.key === key) return cachedTransport.transporter
  const transporter = nodemailer.createTransport({
    host: s.smtpHost,
    port: s.smtpPort,
    secure: s.smtpSecure,
    auth: { user: s.smtpUser, pass: s.smtpPass },
  })
  cachedTransport = { key, transporter }
  return transporter
}

export interface SendOptions {
  to: string
  subject: string
  html: string
  text?: string
  attachments?: { filename: string; content: Buffer; contentType?: string }[]
}

export async function sendMail(opts: SendOptions) {
  const s = await getMailSettings()
  const transporter = await getTransport()
  const from = s.fromName ? `"${s.fromName}" <${s.smtpUser}>` : s.smtpUser
  return transporter.sendMail({
    from,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    text: opts.text,
    attachments: opts.attachments,
  })
}
