import { db } from '@/lib/db'
import { bad, requireAuth } from '@/lib/api-helpers'
import { readFile, unlink } from 'fs/promises'
import path from 'path'

const STORAGE = path.join(process.cwd(), 'storage', 'uploads')

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const url = new URL(req.url)
  const download = url.searchParams.get('download') === '1'
  const item = await db.fileItem.findUnique({ where: { id } })
  if (!item) return bad('Файл не найден', 404)
  try {
    const buf = await readFile(path.join(STORAGE, item.path))
    const headers: Record<string, string> = {
      'Content-Type': item.mime,
      'Content-Length': String(buf.length),
      'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(item.name)}`,
      'Cache-Control': 'private, max-age=3600',
    }
    return new Response(new Uint8Array(buf), { headers })
  } catch {
    return bad('Файл отсутствует на диске', 410)
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const item = await db.fileItem.findUnique({ where: { id } })
  if (item) {
    await unlink(path.join(STORAGE, item.path)).catch(() => null)
    await db.fileItem.delete({ where: { id } }).catch(() => null)
  }
  return Response.json({ deleted: true })
}
