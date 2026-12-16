# Дані

- `raw/` — сирі дані з [Місцевого порталу відкритих даних Львівщини](https://data.loda.gov.ua/), завантажуються скриптом `src/data_load.py`.
- `processed/` — очищені дані після `src/data_quality_analysis.py`.
- `fallback/` — резервна копія набору і водночас приклад CSV-файлу. Її використовують CI (сервери GitHub отримують від порталу помилку 403) та сервіс `data_load` у Docker, якщо портал недоступний.
- `project.db` — локальна база даних SQLite з таблицями `raw_institutions` і `clean_institutions`.

Папки `raw/` і `processed/` та файл `project.db` не зберігаються в Git (див. `.gitignore`), бо містять великі файли.
Щоб отримати дані локально, запустіть:

```bash
python src/data_load.py
```
