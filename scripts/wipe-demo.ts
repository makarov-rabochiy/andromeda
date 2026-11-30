// Разовая зачистка демо-данных: контент удаляем, стадии воронки оставляем (меняем цвета под кокпит)
import { PrismaClient } from '@prisma/client'
const db = new PrismaClient()

async function main() {
  await db.activity.deleteMany()
  await db.visit.deleteMany()
  await db.financeItem.deleteMany()
  await db.checklistItem.deleteMany()
  await db.task.deleteMany()
  await db.page.deleteMany()
  await db.fileItem.deleteMany()
  await db.contact.deleteMany()
  await db.company.deleteMany()
  await db.trip.deleteMany()

  // Кокпит-палитра: сдержанный монохром + розово-фиолетовый акцент
  const remap: Record<string, string> = {
    'Потенциальная': 'graphite',
    'Первый контакт': 'ice',
    'Встреча': 'zinc',
    'Переговоры': 'fuchsia',
    'Клиент': 'violet',
    'Постоянный партнёр': 'violet',
    'Спящая': 'graphite',
    'Отказ': 'rose',
  }
  const stages = await db.stage.findMany()
  for (const s of stages) {
    const color = remap[s.name] || s.color
    if (color !== s.color) {
      await db.stage.update({ where: { id: s.id }, data: { color } })
      console.log(`stage "${s.name}": ${s.color} -> ${color}`)
    }
  }

  const counts = {
    companies: await db.company.count(),
    contacts: await db.contact.count(),
    trips: await db.trip.count(),
    visits: await db.visit.count(),
    tasks: await db.task.count(),
    pages: await db.page.count(),
    stages: await db.stage.count(),
  }
  console.log('Итог:', JSON.stringify(counts))
}

main().finally(() => db.$disconnect())
