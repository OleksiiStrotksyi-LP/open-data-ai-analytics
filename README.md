# Лабораторна робота №1

## з предмету "Середовище та компоненти розробки у моделюванні та аналізі даних"

### Тема: Використання системи контролю версій Git

### Мета:
- Навчитися працювати з відкритими даними: завантажувати, перевіряти якість, досліджувати та візуалізувати їх.
- Опанувати роботу з Git: окрема feature-гілка для кожного модуля, злиття через Pull Request, розв'язання merge-конфліктів, тегування версій.
- Навчитися організовувати файлову структуру аналітичного проєкту (`src`, `data`, `notebooks`, `reports`).

**Проєкт:** аналіз забезпеченості закладів освіти Львівської області укриттями та доступом до інтернету в них.

## Джерело даних

Набір даних «Забезпеченість укриттями закладів освіти та наявність в них доступу до мережі інтернет»,
Департамент освіти і науки Львівської обласної державної адміністрації:
https://data.loda.gov.ua/dataset/5e122bf0-9932-4226-9fb8-ccf07876f221

Набір містить дані про 2057 закладів освіти з 73 територіальних громад.
Файл опубліковано в кодуванні Windows-1251 з роздільником `;`, скрипт завантаження перетворює його в UTF-8.

Дані взято з Місцевого порталу відкритих даних Львівщини, оскільки під час виконання роботи
портал data.gov.ua був недоступний через технічні роботи.

Основні поля набору:

| Поле | Опис |
| --- | --- |
| `Community` | Територіальна громада Львівської області |
| `School` | Назва закладу освіти |
| `TypeOfInstitution` | Тип закладу (ЗЗСО, заклад дошкільної освіти, заклад позашкільної освіти тощо) |
| `Ownership` | Форма власності (комунальна, приватна, державна) |
| `AvailabilityOfShelter` | Укриття: власне, орендоване або відсутнє |
| `InternetInShelter` | Доступ до інтернету в укритті |
| `SpeedOfTrafficInTheShelter` | Сумарна швидкість трафіку в укритті, Мбіт/с |
| `Wi-FiInShelter` | Наявність Wi-Fi в укритті |

## Питання та гіпотези для аналізу

1. **Тип закладу та інтернет в укритті.** Чи відрізняються школи, дошкільні та позашкільні заклади за доступом до інтернету в укритті та за типом укриття (власне чи орендоване)?
   *Гіпотеза:* у школах інтернет в укриттях є частіше, ніж у дошкільних і позашкільних закладах, бо без нього неможливо продовжувати уроки під час тривоги.
2. **Нерівність між громадами.** Наскільки відрізняється частка укриттів з доступом до інтернету в різних громадах?
   *Гіпотеза:* розрив між громадами значний, а Львівська громада як обласний центр має частку вищу за середню по області.
3. **Швидкість інтернету.** Чи залежить швидкість інтернету в укритті від форми власності закладу та наявності Wi-Fi?
   *Гіпотеза:* у приватних закладах і в укриттях з Wi-Fi середня швидкість вища, ніж у комунальних закладах і в укриттях без Wi-Fi.

## Середовище розробки

- **Редактор:** [Zed](https://zed.dev/). Папка проєкту відкрита в Zed: код редагується в ньому, а Git-команди та Python-скрипти запускаються у вбудованому терміналі Zed (PowerShell).
- **Python:** 3.11+ у віртуальному середовищі `venv`. Папка `.venv/` не зберігається в Git (див. `.gitignore`).
- **Git + GitHub:** кожен модуль розробляється в окремій гілці `feature/<назва>` і зливається в `main` через Pull Request.

Створення та активація віртуального середовища (Windows, PowerShell):

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Якщо PowerShell блокує активацію, один раз виконайте `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

## Запуск

Усі скрипти запускаються з кореня репозиторію при активованому `.venv`, саме в такому порядку:

```powershell
python src/data_load.py
python src/data_quality_analysis.py
python src/data_research.py
python src/visualization.py
```

Після цього можна запустити веб-інтерфейс і відкрити в браузері http://localhost:8080:

```powershell
python src/web.py
```

## Запуск у Docker

Потрібен [Docker Desktop](https://www.docker.com/products/docker-desktop/) (у Windows — з бекендом WSL 2).
Усі сервіси збираються та запускаються однією командою з кореня репозиторію:

```powershell
docker compose up --build
```

Сервіси обробки даних виконуються по черзі й завершуються з кодом 0, після чого веб-інтерфейс доступний
за адресою http://localhost:8080. Налаштування можна змінити у файлі `.env`, скопіювавши його з прикладу
(`Copy-Item .env.example .env`); без `.env` використовуються значення за замовчуванням.

### Сервіси

| Сервіс | Dockerfile / образ | Що робить | Запускається після |
| --- | --- | --- | --- |
| `db` | `postgres:17-alpine` | база даних PostgreSQL | — |
| `data_load` | `docker/data_load/Dockerfile` | завантажує CSV, створює таблиці, записує `raw_institutions` | `db` пройшла healthcheck |
| `data_quality_analysis` | `docker/data_quality_analysis/Dockerfile` | перевіряє якість даних, записує `clean_institutions` | `data_load` завершився успішно |
| `data_research` | `docker/data_research/Dockerfile` | перевіряє гіпотези, звіт виводить у лог контейнера | `data_quality_analysis` завершився успішно |
| `visualization` | `docker/visualization/Dockerfile` | зберігає графіки PNG у том `figures` | `data_quality_analysis` завершився успішно |
| `web` | `docker/web/Dockerfile` | Flask-застосунок під gunicorn: сторінка, API та графіки | `db` готова, `visualization` завершився успішно |

Кожен образ побудовано на `python:3.13-slim` і містить лише код свого модуля та потрібні йому бібліотеки
(`docker/<сервіс>/requirements.txt`). Процеси в контейнерах працюють від звичайного користувача `app`, а не від root.

### Порти, мережа і томи

| Що | Значення |
| --- | --- |
| Порт веб-інтерфейсу | `8080` на хості → `8080` у контейнері `web` (змінна `WEB_PORT`) |
| Порт бази даних | `5432` лише всередині мережі `backend`, на хост не відкривається |
| Мережа `backend` | спільна для всіх сервісів, база доступна за іменем `db` |
| Том `pgdata` | файли PostgreSQL, дані зберігаються між запусками |
| Том `figures` | графіки: `visualization` записує, `web` читає (тільки читання) |

### Змінні середовища

| Змінна | За замовчуванням | Призначення |
| --- | --- | --- |
| `POSTGRES_USER` | `analytics` | користувач бази даних |
| `POSTGRES_PASSWORD` | `analytics` | пароль користувача бази даних |
| `POSTGRES_DB` | `shelters` | назва бази даних |
| `WEB_PORT` | `8080` | порт веб-інтерфейсу на хості |
| `DATA_LOAD_FALLBACK` | `1` | якщо портал недоступний, `data_load` бере резервну копію `data/fallback/dataset.csv` |

З цих змінних `compose.yaml` складає `DATABASE_URL`, яку отримують усі сервіси з кодом.

### Корисні команди

Стан контейнерів, звіт дослідження та повторний запуск одного сервісу без залежностей:

```powershell
docker compose ps -a
docker compose logs data_research
docker compose run --rm --no-deps data_research
```

Перевірка бази даних через `psql` у контейнері `db`:

```powershell
docker compose exec db psql -U analytics -d shelters -c "\dt"
docker compose exec db psql -U analytics -d shelters -c "\dT+"
docker compose exec db psql -U analytics -d shelters -c "SELECT count(*) FROM clean_institutions"
```

Зупинка сервісів; з ключем `-v` також видаляються томи з базою даних і графіками:

```powershell
docker compose down
docker compose down -v
```

## Розгортання в Google Cloud

Каталог `infra/terraform/` описує інфраструктуру, на якій проєкт працює в хмарі: мережу, правила firewall,
публічну IP-адресу та віртуальну машину. Під час першого запуску машина сама встановлює Docker, завантажує
цей репозиторій і виконує `docker compose up -d`. Усі команди виконуються в браузері, у Google Cloud Shell.

### 1. Відкрити Cloud Shell

1. Відкрити [Google Cloud Console](https://console.cloud.google.com/) і вибрати проєкт із підключеним білінгом.
2. Натиснути іконку термінала **Activate Cloud Shell** угорі праворуч.
3. Увімкнути потрібні сервіси Google Cloud:

```bash
gcloud services enable compute.googleapis.com iap.googleapis.com
```

4. Якщо команда `terraform version` пропонує встановити Terraform, поставити його в домашню папку:

```bash
mkdir -p ~/bin && cd ~/bin
wget https://releases.hashicorp.com/terraform/1.17.3/terraform_1.17.3_linux_amd64.zip
unzip -o terraform_1.17.3_linux_amd64.zip terraform
rm terraform_1.17.3_linux_amd64.zip
echo 'export PATH="$HOME/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

### 2. Створити інфраструктуру

```bash
cd ~
git clone https://github.com/OleksiiStrotksyi-LP/open-data-ai-analytics
cd open-data-ai-analytics/infra/terraform
cp terraform.tfvars.example terraform.tfvars
```

У `terraform.tfvars` замість `your-project-id` вказати ID свого проєкту Google Cloud, після чого виконати:

```bash
terraform init
terraform fmt -check
terraform validate
terraform plan
terraform apply
```

`terraform apply` просить підтвердження: треба ввести `yes`. Наприкінці він показує публічну адресу
(`public_ip`), адресу сайту (`web_url`) і команду для підключення до машини (`ssh_command`).

### 3. Перевірити результат

Після `apply` машина ще кілька хвилин встановлює Docker і збирає образи. Дочекатися завершення можна на самій
машині, підключившись командою з `ssh_command`:

```bash
cloud-init status --wait
sudo docker compose --project-directory /opt/open-data-ai-analytics ps -a
```

Очікуваний результат: `status: done`, сервіси `db` і `web` працюють, чотири модулі обробки завершилися з кодом 0.
Далі в Cloud Shell перевірити відповідь сайту (має бути `200`) і відкрити адресу з `web_url` у браузері:

```bash
curl -s -o /dev/null -w "%{http_code}\n" $(terraform output -raw web_url)
```

### 4. Видалити інфраструктуру

```bash
terraform destroy
```

Віртуальна машина автоматично зупиняється через 3 години (змінна `max_run_hours`), але публічна адреса
тарифікується й тоді, тому після роботи ресурси треба видаляти. Файл `terraform.tfstate` до цього моменту видаляти
не можна: без нього Terraform не знатиме, що саме він створив.

### Файли і змінні

| Файл | Вміст |
| --- | --- |
| `main.tf` | провайдер Google, мережа, підмережа, firewall, публічна адреса, віртуальна машина |
| `variables.tf` | вхідні змінні з типами, значеннями за замовчуванням і перевірками |
| `outputs.tf` | значення, які Terraform показує після створення ресурсів |
| `cloud-init.yaml` | шаблон налаштування машини під час першого запуску |
| `terraform.tfvars.example` | приклад файлу зі значеннями змінних |
| `.terraform.lock.hcl` | зафіксована версія провайдера та її контрольні суми |

Обов'язкова лише змінна `project_id`. Найчастіше змінюють такі:

| Змінна | За замовчуванням | Призначення |
| --- | --- | --- |
| `region`, `zone` | `us-central1`, `us-central1-a` | де створюються ресурси |
| `machine_type` | `e2-medium` | тип машини (2 vCPU, 4 ГБ пам'яті) |
| `web_port` | `8080` | порт веб-інтерфейсу |
| `max_run_hours` | `3` | через скільки годин машина зупиниться автоматично |
| `app_ref` | `main` | гілка або тег репозиторію, який розгортається |

## База даних

Модулі обмінюються даними через базу даних. Таблиць дві:

| Таблиця | Хто записує | Хто читає |
| --- | --- | --- |
| `raw_institutions` | `data_load` | `data_quality_analysis`, `web` |
| `clean_institutions` | `data_quality_analysis` | `data_research`, `visualization`, `web` |

Схему описано в `src/database.py` за допомогою SQLAlchemy, а `data_load` під час кожного запуску створює таблиці заново.
`raw_institutions` зберігає рядки CSV без змін (усі поля текстові). `clean_institutions` містить очищені дані:
категорії мають тип ENUM, швидкість — `double precision`, а поле `raw_id` посилається на вихідний рядок
у `raw_institutions`.

Адреса бази задається змінною середовища `DATABASE_URL`. У Docker це PostgreSQL із сервісу `db`. Якщо змінна
не задана, використовується локальний файл SQLite `data/project.db` (ENUM там зберігаються як текст): так модулі
працюють без окремого сервера бази, зокрема в CI.

## Структура проєкту

```
data/             дані: fallback/dataset.csv — приклад CSV (raw/, processed/ і project.db не зберігаються в Git)
docker/           Dockerfile і requirements.txt для кожного сервісу
infra/terraform/  інфраструктура в Google Cloud (Terraform) і cloud-init.yaml
notebooks/        Jupyter-ноутбуки для експериментів
src/              код модулів (database.py — схема та робота з базою даних)
web/              сторінка веб-інтерфейсу (HTML + JavaScript)
reports/figures/  графіки
compose.yaml      опис усіх сервісів для Docker Compose
.env.example      приклад змінних середовища для compose.yaml
.dockerignore     файли, які не потрапляють в образи
```

## Модулі

- `data_load` — завантажує набір даних у `data/raw/`, створює таблиці та записує дані в `raw_institutions`.
- `data_quality_analysis` — читає `raw_institutions`, перевіряє якість даних, уніфікує категорії та зберігає очищений набір у `data/processed/` і таблицю `clean_institutions`.
- `data_research` — читає `clean_institutions`, перевіряє три гіпотези та будує модель логістичної регресії, що прогнозує наявність інтернету в укритті.
- `visualization` — читає `clean_institutions`, будує графіки для кожної гіпотези та зберігає їх у `reports/figures/`.
- `web` — Flask-сервер, що віддає сторінку з `web/`, дані з таблиць `raw_institutions` і `clean_institutions` та графіки. Сторінка (SPA на HTML, JavaScript і Tailwind) сама рахує підсумки якості даних і перевірки гіпотез.
