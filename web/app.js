const state = { raw: [], clean: [], figures: [] };

const KIND_ORDER = ["школа", "дошкільний заклад", "позашкільний заклад"];
const INTERNET_ORDER = ["так", "частково", "ні", "не вказано"];
const MIN_INSTITUTIONS = 10;
const LVIV = "Львівська";
const ROWS_LIMIT = 200;

const INTERNET = {
  "так": { label: "є інтернет", square: "bg-shelter" },
  "частково": { label: "частково", square: "bg-shelter-soft" },
  "ні": { label: "немає інтернету", square: "bg-defence" },
  "не вказано": { label: "не вказано", square: "bg-unknown" },
};

const COLUMN_LABELS = {
  Ownership: "Форма власності",
  AvailabilityOfShelter: "Укриття",
  InternetInShelter: "Інтернет в укритті",
  "Wi-FiInShelter": "Wi-Fi в укритті",
  EDRPOU: "Код ЄДРПОУ",
  EDEBO: "Код ЄДЕБО",
  ISUO: "Код ІСУО",
  SpeedOfTrafficInTheShelter: "Швидкість інтернету",
};

const FIGURE_TITLES = {
  "internet_by_institution_kind.png": "Частка закладів з інтернетом в укритті за типом закладу",
  "shelter_type_by_institution_kind.png": "Тип укриття за типом закладу",
  "community_internet_share.png": "Розподіл громад за часткою укриттів з інтернетом",
  "speed_by_ownership_and_wifi.png": "Середня швидкість інтернету за формою власності та Wi-Fi",
};

const VERDICTS = {
  "підтверджується": { icon: "✓", style: "bg-yes/10 text-yes border-yes/30", bar: "border-yes" },
  "підтверджується частково": { icon: "◐", style: "bg-partial/10 text-partial border-partial/30", bar: "border-partial" },
  "не підтверджується": { icon: "✕", style: "bg-no/10 text-no border-no/30", bar: "border-no" },
};

const showSpaces = (value) => String(value).replace(/^ +| +$/g, (spaces) => "␣".repeat(spaces.length));

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const number = (value, digits = 1) =>
  value == null || Number.isNaN(value)
    ? "—"
    : value.toLocaleString("uk-UA", { minimumFractionDigits: digits, maximumFractionDigits: digits });

const integer = (value) => value.toLocaleString("uk-UA");
const percent = (value) => `${number(value)}%`;
const mean = (values) => (values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : NaN);

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function groupBy(rows, column) {
  const groups = new Map();
  for (const row of rows) {
    const key = row[column];
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return groups;
}

function countValues(rows, column) {
  const counts = new Map();
  for (const row of rows) {
    const value = row[column] ?? "(порожньо)";
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}

const hasInternet = (row) => row.InternetInShelter === "так";
const internetShare = (rows) => (rows.length ? (rows.filter(hasInternet).length / rows.length) * 100 : NaN);

function verdict(checks) {
  if (checks.every(Boolean)) return "підтверджується";
  if (checks.some(Boolean)) return "підтверджується частково";
  return "не підтверджується";
}

const pageTitle = (title, lead) => `
  <h1 class="font-display text-2xl font-semibold leading-tight sm:text-3xl">${escapeHtml(title)}</h1>
  ${lead ? `<p class="mt-3 max-w-[68ch] text-slate">${lead}</p>` : ""}`;

const sectionTitle = (text) => `<h2 class="mb-4 font-display text-base font-semibold">${escapeHtml(text)}</h2>`;

const panel = (content, extra = "") => `<div class="border border-line bg-white p-5 sm:p-6 ${extra}">${content}</div>`;

function facts(items) {
  const cells = items
    .map(
      ([value, label]) => `
        <div class="bg-white px-5 py-4">
          <div class="font-display text-xl font-semibold tabular-nums">${escapeHtml(value)}</div>
          <div class="mt-1 text-sm text-slate">${escapeHtml(label)}</div>
        </div>`,
    )
    .join("");
  return `<div class="grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">${cells}</div>`;
}

function bars(items, { max, format, color = "bg-shelter" }) {
  const scale = max ?? Math.max(...items.map(([, value]) => value), 1);
  return `<div class="space-y-3">${items
    .map(
      ([label, value, note]) => `
        <div class="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 sm:grid-cols-[minmax(7rem,13rem)_1fr_6rem]">
          <span class="col-start-1 row-start-1 leading-snug">${escapeHtml(label)}${note ? `<span class="block text-xs text-slate">${escapeHtml(note)}</span>` : ""}</span>
          <span class="col-span-2 row-start-2 h-3 bg-mist sm:col-span-1 sm:col-start-2 sm:row-start-1"><span class="block h-full ${color}" style="width:${Math.max(0, (value / scale) * 100)}%"></span></span>
          <span class="col-start-2 row-start-1 text-right font-medium tabular-nums sm:col-start-3">${escapeHtml(format(value))}</span>
        </div>`,
    )
    .join("")}</div>`;
}

function verdictBadge(result) {
  const v = VERDICTS[result];
  return `<span class="inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-sm font-medium whitespace-nowrap ${v.style}"><span aria-hidden="true">${v.icon}</span>${escapeHtml(result)}</span>`;
}

function overviewView() {
  const clean = state.clean;
  const communities = new Set(clean.map((row) => row.Community)).size;
  const sorted = [...clean].sort(
    (a, b) => INTERNET_ORDER.indexOf(a.InternetInShelter) - INTERNET_ORDER.indexOf(b.InternetInShelter),
  );
  const squares = sorted
    .map(
      (row) =>
        `<span class="aspect-square ${INTERNET[row.InternetInShelter].square}" title="${escapeHtml(`${row.School} (${row.Community})`)}"></span>`,
    )
    .join("");
  const legend = INTERNET_ORDER.map((status) => {
    const count = clean.filter((row) => row.InternetInShelter === status).length;
    return `
      <li class="flex items-center gap-2">
        <span class="h-3.5 w-3.5 ${INTERNET[status].square}"></span>
        <span>${escapeHtml(INTERNET[status].label)}</span>
        <span class="font-medium tabular-nums">${integer(count)}</span>
        <span class="text-slate tabular-nums">${percent((count / clean.length) * 100)}</span>
      </li>`;
  }).join("");

  return `
    <section>
      <h1 class="max-w-[20ch] font-display text-3xl font-semibold leading-[1.15] sm:text-5xl">Чи є інтернет в укриттях шкіл і садків Львівщини</h1>
      <p class="mt-5 max-w-[62ch] text-lg text-slate">${integer(clean.length)} закладів освіти з ${communities} громад. Кожен квадрат — один заклад: колір показує, чи є інтернет у його укритті. Наведіть курсор на квадрат, щоб побачити назву.</p>
      <div class="mt-8 grid gap-[3px]" style="grid-template-columns: repeat(auto-fill, minmax(9px, 1fr))" role="img" aria-label="Заклади освіти за наявністю інтернету в укритті">${squares}</div>
      <ul class="mt-5 flex flex-wrap gap-x-8 gap-y-2">${legend}</ul>
    </section>
    <section class="mt-14">
      ${facts([
        [percent(internetShare(clean)), "закладів мають інтернет в укритті"],
        [integer(communities), "територіальні громади"],
        [integer(state.raw.length), "записів у сирих даних"],
        [integer(state.raw.length - state.clean.length), "записів видалено під час очищення"],
      ])}
    </section>`;
}

function dataView() {
  const kinds = KIND_ORDER.map((kind) => `<option>${escapeHtml(kind)}</option>`).join("");
  const field = "border border-line bg-white px-3 py-2";
  return `
    ${pageTitle("Дані", "Очищений набір з таблиці clean_institutions. Пошук працює за назвою закладу та громадою.")}
    <div class="mt-6 flex flex-wrap gap-3">
      <label class="sr-only" for="search">Пошук</label>
      <input id="search" type="search" class="${field} w-full sm:w-96" placeholder="Наприклад, Стрийська або гімназія">
      <label class="sr-only" for="kind">Тип закладу</label>
      <select id="kind" class="${field}"><option value="">Усі типи закладів</option>${kinds}</select>
    </div>
    <div id="data-table" class="mt-4"></div>`;
}

function statusCell(value) {
  const status = INTERNET[value];
  const dot = status ? `<span class="h-2.5 w-2.5 shrink-0 ${status.square}"></span>` : "";
  return `<span class="inline-flex items-center gap-2">${dot}${escapeHtml(value)}</span>`;
}

function updateDataTable() {
  const query = document.getElementById("search").value.trim().toLowerCase();
  const kind = document.getElementById("kind").value;
  const rows = state.clean.filter(
    (row) =>
      (!kind || row.InstitutionKind === kind) &&
      (!query || `${row.Community} ${row.School}`.toLowerCase().includes(query)),
  );
  const shown = rows.slice(0, ROWS_LIMIT);
  const note = rows.length > shown.length ? `, показано перші ${integer(shown.length)}` : "";
  const th = (text, align = "text-left") =>
    `<th class="sticky top-0 border-b border-line bg-mist px-3 py-2 font-medium whitespace-nowrap ${align}">${escapeHtml(text)}</th>`;
  const body = shown
    .map(
      (row) => `
        <tr class="border-b border-line/70 align-top hover:bg-mist/60">
          <td class="px-3 py-2">${escapeHtml(row.Community)}</td>
          <td class="min-w-72 px-3 py-2">${escapeHtml(row.School)}</td>
          <td class="px-3 py-2 whitespace-nowrap">${escapeHtml(row.InstitutionKind)}</td>
          <td class="px-3 py-2">${escapeHtml(row.Ownership)}</td>
          <td class="px-3 py-2">${escapeHtml(row.AvailabilityOfShelter)}</td>
          <td class="px-3 py-2 whitespace-nowrap">${statusCell(row.InternetInShelter)}</td>
          <td class="px-3 py-2 whitespace-nowrap">${statusCell(row["Wi-FiInShelter"])}</td>
          <td class="px-3 py-2 text-right tabular-nums">${row.SpeedOfTrafficInTheShelter == null ? "—" : number(row.SpeedOfTrafficInTheShelter, 0)}</td>
        </tr>`,
    )
    .join("");
  const empty = `<p class="border border-line bg-white p-6 text-slate">Нічого не знайдено. Змініть запит або оберіть інший тип закладу.</p>`;
  document.getElementById("data-table").innerHTML = `
    <p class="mb-2 text-sm text-slate">Знайдено ${integer(rows.length)}${note}</p>
    ${rows.length ? `
      <div class="max-h-[70vh] overflow-auto border border-line bg-white">
        <table class="w-full border-collapse text-sm">
          <thead><tr>${th("Громада")}${th("Заклад")}${th("Тип")}${th("Власність")}${th("Укриття")}${th("Інтернет")}${th("Wi-Fi")}${th("Мбіт/с", "text-right")}</tr></thead>
          <tbody>${body}</tbody>
        </table>
      </div>` : empty}`;
}

function valueList(title, entries, struck = new Set()) {
  const items = entries
    .map(
      ([value, count]) => `
        <li class="flex justify-between gap-4 py-1 ${struck.has(value) ? "text-slate line-through" : ""}">
          <span>${escapeHtml(showSpaces(value))}</span><span class="tabular-nums">${integer(count)}</span>
        </li>`,
    )
    .join("");
  return `<div><h3 class="mb-1 text-sm text-slate">${escapeHtml(title)}</h3><ul class="divide-y divide-line/70">${items}</ul></div>`;
}

function qualityView() {
  const raw = state.raw;
  const clean = state.clean;
  const columns = Object.keys(raw[0] ?? {});
  const missing = columns
    .map((column) => [COLUMN_LABELS[column] ?? column, raw.filter((row) => row[column] == null).length])
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);

  const seen = new Set();
  let duplicates = 0;
  for (const row of raw) {
    const key = JSON.stringify(row);
    if (seen.has(key)) duplicates += 1;
    else seen.add(key);
  }

  const notNumeric = raw.filter((row) => {
    const value = row.SpeedOfTrafficInTheShelter;
    return value != null && Number.isNaN(Number(String(value).replace(",", ".")));
  }).length;
  const conflicts = clean.filter((row) => row.InternetInShelter === "ні" && row.SpeedOfTrafficInTheShelter > 0).length;

  const variants = ["Ownership", "AvailabilityOfShelter", "InternetInShelter", "Wi-FiInShelter"]
    .map((column) => {
      const before = countValues(raw, column);
      const after = countValues(clean, column);
      const kept = new Set(after.map(([value]) => value));
      const struck = new Set(before.map(([value]) => value).filter((value) => !kept.has(value)));
      return panel(`
        <h3 class="mb-4 font-semibold">${escapeHtml(COLUMN_LABELS[column])}</h3>
        <div class="grid gap-6 sm:grid-cols-2">
          ${valueList("До очищення", before, struck)}
          ${valueList("Після очищення", after)}
        </div>`);
    })
    .join("");

  return `
    ${pageTitle("Якість даних", "Сирі дані з порталу порівнюються з очищеними. Закреслено значення, яких після очищення не лишилося: їх об'єднано з правильним написанням або замінено на «не вказано». Знак ␣ позначає зайвий пробіл.")}
    <section class="mt-8">
      ${facts([
        [`${integer(raw.length)} → ${integer(clean.length)}`, "записів до і після очищення"],
        [integer(duplicates), "повних дублікатів"],
        [integer(notNumeric), "нечислових значень швидкості"],
        [integer(conflicts), "суперечностей «інтернету немає, але швидкість більша за 0»"],
      ])}
    </section>
    <section class="mt-10">
      ${panel(`${sectionTitle("Пропущені значення в сирих даних")}
        ${bars(
          missing.map(([label, count]) => [label, count, `${percent((count / raw.length) * 100)} записів`]),
          { format: integer, color: "bg-unknown" },
        )}`)}
    </section>
    <section class="mt-10">
      ${sectionTitle("Варіанти написання до і після очищення")}
      <div class="grid gap-6 lg:grid-cols-2">${variants}</div>
    </section>`;
}

function hypothesisBlock(code, statement, result, body) {
  return `
    <article class="border border-l-4 border-line ${VERDICTS[result].bar} bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <h2 class="max-w-[60ch] font-semibold"><span class="mr-2 font-display">${code}</span>${escapeHtml(statement)}</h2>
        ${verdictBadge(result)}
      </div>
      <div class="mt-5">${body}</div>
    </article>`;
}

function hypothesesView() {
  const clean = state.clean;

  const byKind = KIND_ORDER.map((kind) => [kind, internetShare(clean.filter((row) => row.InstitutionKind === kind))]);
  const schoolShare = byKind[0][1];
  const h1 = verdict([byKind.slice(1).every(([, share]) => schoolShare > share)]);

  const communities = [...groupBy(clean, "Community")].map(([name, rows]) => ({
    name,
    count: rows.length,
    share: internetShare(rows),
  }));
  const compared = communities.filter((c) => c.count >= MIN_INSTITUTIONS).sort((a, b) => a.share - b.share);
  const shares = compared.map((c) => c.share);
  const lowest = Math.min(...shares);
  const highest = Math.max(...shares);
  const oblast = internetShare(clean);
  const lviv = communities.find((c) => c.name === LVIV)?.share ?? NaN;
  const h2 = verdict([highest - lowest > 30, lviv > oblast]);

  const withSpeed = clean.filter((row) => row.SpeedOfTrafficInTheShelter != null);
  const speedBy = (column, excluded) =>
    [...groupBy(withSpeed.filter((row) => row[column] !== excluded), column)]
      .map(([name, rows]) => [name, mean(rows.map((row) => row.SpeedOfTrafficInTheShelter)), `${integer(rows.length)} закладів`])
      .sort((a, b) => b[1] - a[1]);
  const byOwnership = speedBy("Ownership");
  const byWifi = speedBy("Wi-FiInShelter", "не вказано");
  const speedOf = (list, name) => list.find(([n]) => n === name)?.[1] ?? NaN;
  const h3 = verdict([
    speedOf(byOwnership, "Приватна") > speedOf(byOwnership, "Комунальна"),
    speedOf(byWifi, "так") > speedOf(byWifi, "ні"),
  ]);
  const speedMax = Math.max(...byOwnership.map(([, v]) => v), ...byWifi.map(([, v]) => v));
  const mbps = (value) => `${number(value)} Мбіт/с`;

  const h2Facts = [
    [`Громад із щонайменше ${MIN_INSTITUTIONS} закладами`, integer(compared.length)],
    ["Частка в громадах", `від ${percent(lowest)} до ${percent(highest)}`],
    ["Медіана по громадах", percent(median(shares))],
    ["Середнє по області", percent(oblast)],
    ["Львівська громада", percent(lviv)],
  ]
    .map(([label, value]) => `<div class="flex justify-between gap-4 py-1.5"><dt class="text-slate">${escapeHtml(label)}</dt><dd class="font-medium tabular-nums">${escapeHtml(value)}</dd></div>`)
    .join("");

  return `
    ${pageTitle("Гіпотези", "Усі розрахунки зроблено в браузері з таблиці clean_institutions. Модель логістичної регресії рахує модуль data_research, її результат — у його виводі.")}
    <div class="mt-8 space-y-6">
      ${hypothesisBlock(
        "H1",
        "У школах інтернет в укриттях є частіше, ніж у дошкільних і позашкільних закладах",
        h1,
        bars(byKind, { max: 100, format: percent }),
      )}
      ${hypothesisBlock(
        "H2",
        "Розрив між громадами значний, а Львівська громада вища за середнє по області",
        h2,
        `<div class="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
          <dl class="divide-y divide-line/70">${h2Facts}</dl>
          <div>
            <h3 class="mb-3 text-sm text-slate">Громади з найнижчою часткою укриттів з інтернетом</h3>
            ${bars(compared.slice(0, 5).map((c) => [c.name, c.share, `${integer(c.count)} закладів`]), { max: 100, format: percent, color: "bg-defence" })}
          </div>
        </div>`,
      )}
      ${hypothesisBlock(
        "H3",
        "У приватних закладах і в укриттях з Wi-Fi швидкість інтернету вища",
        h3,
        `<div class="grid gap-8 lg:grid-cols-2">
          <div><h3 class="mb-3 text-sm text-slate">Середня швидкість за формою власності</h3>${bars(byOwnership, { max: speedMax, format: mbps })}</div>
          <div><h3 class="mb-3 text-sm text-slate">Середня швидкість за наявністю Wi-Fi</h3>${bars(byWifi, { max: speedMax, format: mbps })}</div>
        </div>`,
      )}
    </div>`;
}

function chartsView() {
  if (!state.figures.length) {
    return `${pageTitle("Графіки")}${panel(`<p class="text-slate">Графіків ще немає. Запустіть модуль visualization, і вони з'являться тут.</p>`, "mt-8")}`;
  }
  const order = Object.keys(FIGURE_TITLES);
  const rank = (name) => (order.includes(name) ? order.indexOf(name) : order.length);
  const figures = [...state.figures]
    .sort((x, y) => rank(x) - rank(y))
    .map((name) => {
      const title = FIGURE_TITLES[name] ?? name;
      return `
        <figure class="border border-line bg-white p-4">
          <img src="/figures/${encodeURIComponent(name)}" alt="${escapeHtml(title)}" class="w-full" loading="lazy">
          <figcaption class="mt-3 text-sm text-slate">${escapeHtml(title)}</figcaption>
        </figure>`;
    })
    .join("");
  return `
    ${pageTitle("Графіки", "Графіки будує модуль visualization і зберігає в reports/figures.")}
    <div class="mt-8 grid gap-6 lg:grid-cols-2">${figures}</div>`;
}

const views = {
  overview: overviewView,
  data: dataView,
  quality: qualityView,
  hypotheses: hypothesesView,
  charts: chartsView,
};

function render() {
  const name = views[location.hash.slice(1)] ? location.hash.slice(1) : "overview";
  document.getElementById("app").innerHTML = views[name]();
  document.querySelectorAll("#nav a").forEach((link) => {
    if (link.getAttribute("href") === `#${name}`) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  if (name === "data") {
    document.getElementById("search").addEventListener("input", updateDataTable);
    document.getElementById("kind").addEventListener("change", updateDataTable);
    updateDataTable();
  }
  window.scrollTo(0, 0);
}

async function fetchJson(url) {
  const response = await fetch(url);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? `${url}: ${response.status}`);
  return body;
}

async function start() {
  try {
    const [raw, clean, figures] = await Promise.all(["/api/raw", "/api/clean", "/api/figures"].map(fetchJson));
    Object.assign(state, { raw, clean, figures });
    window.addEventListener("hashchange", render);
    render();
  } catch (error) {
    document.getElementById("app").innerHTML = panel(`
      <h1 class="font-display text-lg font-semibold">Дані не завантажилися</h1>
      <p class="mt-2 text-slate">${escapeHtml(error.message)}</p>
      <p class="mt-2 text-slate">Запустіть модулі data_load і data_quality_analysis, а потім оновіть сторінку.</p>`);
  }
}

start();
