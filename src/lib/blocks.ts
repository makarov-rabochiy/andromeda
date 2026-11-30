'use client'

import type { PageBlock } from './types'
import { uid } from './format'

export const BLOCK_LABELS: Record<string, { label: string; hint: string }> = {
  paragraph: { label: 'Текст', hint: 'Обычный абзац' },
  heading1: { label: 'Заголовок 1', hint: 'Крупный' },
  heading2: { label: 'Заголовок 2', hint: 'Средний' },
  heading3: { label: 'Заголовок 3', hint: 'Мелкий' },
  bullet: { label: 'Список', hint: 'Маркированный' },
  todo: { label: 'Чекбокс', hint: 'Задача с галочкой' },
  quote: { label: 'Цитата', hint: 'Выделенная' },
  callout: { label: 'Коллаут', hint: 'С подсказкой' },
  divider: { label: 'Разделитель', hint: 'Линия' },
  code: { label: 'Код', hint: 'Моношрифт' },
  file: { label: 'Файл', hint: 'PDF, DOCX, XLSX…' },
  page: { label: 'Подстраница', hint: 'Ссылка на страницу' },
}

export const PAGE_TEMPLATES: { id: string; title: string; desc: string; icon: string; blocks: PageBlock[] }[] = [
  {
    id: 'empty',
    title: 'Пустая страница',
    desc: 'Начать с чистого листа',
    icon: '📄',
    blocks: [{ id: 'b', type: 'paragraph', content: '' }],
  },
  {
    id: 'trip-report',
    title: 'Отчёт по поездке',
    desc: 'Выводы, встречи, финансы',
    icon: '📋',
    blocks: [
      { id: 'b1', type: 'callout', content: 'Краткая сводка: контрагентов • встреч • главный вывод', icon: '📌' },
      { id: 'b2', type: 'heading2', content: 'Главные выводы' },
      { id: 'b3', type: 'bullet', content: 'Вывод 1' },
      { id: 'b4', type: 'bullet', content: 'Вывод 2' },
      { id: 'b5', type: 'heading2', content: 'Финансы' },
      { id: 'b6', type: 'paragraph', content: 'Получено …, потрачено …, остаток …' },
      { id: 'b7', type: 'heading2', content: 'Следующие шаги' },
      { id: 'b8', type: 'todo', content: 'Отправить КП' },
    ],
  },
  {
    id: 'meeting-protocol',
    title: 'Протокол встречи',
    desc: 'Присутствующие, вопросы, решения',
    icon: '🗒️',
    blocks: [
      { id: 'b1', type: 'heading2', content: 'Присутствовали' },
      { id: 'b2', type: 'bullet', content: 'Имя, должность' },
      { id: 'b3', type: 'heading2', content: 'Обсудили' },
      { id: 'b4', type: 'bullet', content: 'Вопрос' },
      { id: 'b5', type: 'heading2', content: 'Договорённости' },
      { id: 'b6', type: 'todo', content: 'Что сделать' },
      { id: 'b7', type: 'quote', content: 'Важная цитата с встречи' },
    ],
  },
  {
    id: 'company-passport',
    title: 'Паспорт клиента',
    desc: 'Профиль, ключевые люди, история',
    icon: '🏢',
    blocks: [
      { id: 'b1', type: 'heading2', content: 'Профиль' },
      { id: 'b2', type: 'bullet', content: 'Отрасль:' },
      { id: 'b3', type: 'bullet', content: 'Город:' },
      { id: 'b4', type: 'heading2', content: 'Ключевые люди' },
      { id: 'b5', type: 'bullet', content: 'Имя — должность — телефон' },
      { id: 'b6', type: 'heading2', content: 'История работы' },
      { id: 'b7', type: 'paragraph', content: '' },
      { id: 'b8', type: 'heading2', content: 'Текущие задачи' },
      { id: 'b9', type: 'todo', content: '' },
    ],
  },
]

export function makeBlock(type: string): PageBlock {
  const b: PageBlock = { id: uid(), type: type as PageBlock['type'], content: '' }
  if (type === 'todo') b.checked = false
  if (type === 'callout') b.icon = '💡'
  return b
}
