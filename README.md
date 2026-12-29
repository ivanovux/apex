# Apex · Бортжурнал автомобиля

Веб-приложение для GitHub Pages. Интерфейс, шрифты, иконки и модели загружаются из этого репозитория. Маршруты относительно /apex/ — #login, #signup, #home, #journal, #plan. Для гаража, бортжурнала и планов требуется вход по одноразовому коду.

Supabase Auth отвечает за подтверждение почты. Функция Postgres apex_journal проверяет сеанс, пользователя и версию гаража при сохранении. Журналы разделены по пользователю и экземпляру машины. Функция apex-remove выполняет отдельное подтверждение удаления. В сборку входит только публичный ключ. Не добавляйте сюда пароли, серверные ключи, рабочие данные или копии журналов.

База Apex независима от FORMA и прежнего сервиса. Старая история не появляется в новой базе автоматически. Экспорт и восстановление JSON выполняются для каждой машины отдельно. Перед заменой существующего журнала сохраните его копию.

## Авторы и лицензии

Модели адаптированы для Apex, изменены геометрия и материалы. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- [Cadillac CTS-V](https://sketchfab.com/3d-models/vehicle-cadillac-cts-v-36814d2dd58a451b88b2e14ecc72f1be) — Thcyrax
- [Mazdaspeed 323 Familia](https://sketchfab.com/3d-models/mazdaspeed-323-familia-418c27415f234a2fa26ee97dba7a30ee) — Nieve5677
- [Honda Accord 2004](https://sketchfab.com/3d-models/honda-accord-2004-deefd0face794e3b89b8f7908bbf2235) — dirocris
- [Toyota Corolla E100](https://sketchfab.com/3d-models/toyota-corolla-mk7-e100-1992-1997-c5ca8d403fbe40a1a438e1cb59d0469c) — Mercedesiarz_2025, адаптация для Sprinter.

Nissan AD создан для Apex. Golos Text — SIL OFL 1.1. Three.js — MIT. Уведомления о лицензиях входят в поставку.
