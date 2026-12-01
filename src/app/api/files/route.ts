import { db } from '@/lib/db'
import { ok, bad, requireAuth } from '@/lib/api-helpers'
import { mkdir, writeFile } from 'fs/promises'
import path from 'path'
import { randomUUID } from 'crypto'

const STORAGE = path.join(process.cwd(), 'storage', 'uploads')

export async function POST(req: Request) {
  const denied = await requireAuth()
  if (denied) return denied
  try {
    const form = await req.formData()
    const file = form.get('file') as File | null
    const relatedType = (form.get('relatedType') as string) || null
    const relatedId = (form.get('relatedId') as string) || null
    if (!file) return bad('Файл не получен')

    const maxSize = 25 * 1024 * 1024
    if (file.size > maxSize) return bad('Файл больше 25 МБ')

    await mkdir(STORAGE, { recursive: true })
    const safeName = file.name.replace(/[\/\\]/g, '_')
    const ext = path.extname(safeName) || ''
    const diskName = `${randomUUID()}${ext}`
    const buf = Buffer.from(await file.arrayBuffer())
    await writeFile(path.join(STORAGE, diskName), buf)

    const item = await db.fileItem.create({
      data: {
        name: safeName,
        mime: file.type || 'application/octet-stream',
        size: file.size,
        path: diskName,
        relatedType,
        relatedId,
      },
    })
    return ok(item)
  } catch (e) {
    console.error('upload failed', e)
    return bad('Не удалось загрузить файл', 500)
  }
}
