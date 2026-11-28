# Календарь сева — Таджикистан

Одностраничное веб-приложение на чистых **HTML, CSS и JavaScript** (без сборки, без фреймворков и без API-ключей) для расчёта рекомендуемого окна сева, риска весенних заморозков и ожидаемой даты созревания сельхозкультур в Таджикистане по данным Open-Meteo за 2016–2025 годы.

> Учебное приложение. Агрономические значения ориентировочные, их должен проверить специалист.

## Файлы для публикации на GitHub

Для работы сайта на GitHub Pages достаточно всего трёх файлов в корне репозитория:

- `index.html` — разметка страницы
- `style.css` — оформление и адаптивность
- `app.js` — карта Leaflet, запросы Open-Meteo, кэширование и расчёты

## Как опубликовать на GitHub Pages за 1 минуту

1. Создайте новый публичный репозиторий на GitHub (например, `kalendar-seva-tajikistan`).
2. Загрузите в корень репозитория файлы `index.html`, `style.css` и `app.js` (через кнопку **Add file → Upload files** на сайте GitHub или через `git push`).
3. Откройте в репозитории **Settings → Pages**.
4. В разделе **Build and deployment** выберите:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` и папку `/ (root)`
5. Нажмите **Save** — через 1–2 минуты сайт станет доступен по адресу:
   `https://<ваш-логин>.github.io/<имя-репозитория>/`

## Источники данных

- [Open-Meteo Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api)
- [OpenStreetMap](https://www.openstreetmap.org/copyright) (`© OpenStreetMap contributors`)
- [Leaflet](https://leafletjs.com/)
