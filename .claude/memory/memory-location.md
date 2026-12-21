---
name: memory-location
description: Память этого проекта хранить в папке проекта (.claude/memory), а не в глобальной ~/.claude/projects/.../memory
metadata:
  type: feedback
---

Все записи памяти для этого проекта хранить в `C:\Users\User\expence-tracker\.claude\memory\` (вместе с индексом `MEMORY.md`), а не в глобальной папке `~/.claude/projects/C--Users-User-expence-tracker/memory/`.

**Why:** пользователь хочет, чтобы память проекта лежала вместе с проектом. Путь задан через `autoMemoryDirectory` в `.claude/settings.local.json` (в общем `.claude/settings.json` эта настройка игнорируется).

**How to apply:** новые записи и изменения в индексе писать только в `.claude/memory/` проекта. Если в инструкциях сессии указан глобальный путь (например, настройка ещё не подхватилась), всё равно писать в папку проекта. Связано: [[fsd-architecture]].
