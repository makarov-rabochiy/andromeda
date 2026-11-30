'use client'

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {}
  if (init?.body && !(init.body instanceof FormData)) headers['Content-Type'] = 'application/json'
  const res = await fetch(path, { ...init, headers: { ...headers, ...init?.headers as Record<string, string> } })
  if (!res.ok) {
    let msg = res.statusText
    try {
      const j = await res.json()
      msg = j.error || msg
    } catch { /* ignore */ }
    throw new Error(msg)
  }
  return res.json()
}

export async function uploadFile(file: File, relatedType: string, relatedId: string) {
  const form = new FormData()
  form.append('file', file)
  form.append('relatedType', relatedType)
  form.append('relatedId', relatedId)
  const res = await fetch('/api/files', { method: 'POST', body: form })
  if (!res.ok) throw new Error('Не удалось загрузить файл')
  return res.json()
}

export function download(path: string) {
  const a = document.createElement('a')
  a.href = path
  a.download = ''
  document.body.appendChild(a)
  a.click()
  a.remove()
}
