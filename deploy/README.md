# Деплой-файлы Andromeda

Пока у PAT нет scope `workflow`, файлы из этой папки нужно вручную перенести в GitHub:

1. **CI (линтер на каждый push):**
   - Создайте файл `.github/workflows/ci.yml` в репозитории
   - Скопируйте содержимое из `deploy/ci.yml`

2. **Ежедневный бэкап Turso (03:00 UTC):**
   - Создайте файл `.github/workflows/backup.yml`
   - Скопируйте содержимое из `deploy/backup.yml`
   - Добавьте Actions Secret `BACKUP_SECRET` (значение — у администратора Andromeda,
     оно же задано в env Vercel). Репозиторий → Settings → Secrets and variables →
     Actions → New repository secret

После переноса файлы из `deploy/` можно удалить.
