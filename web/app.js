const state = { raw: [], clean: [], figures: [] };

const CHECKED_COLUMNS = ["Ownership", "AvailabilityOfShelter", "InternetInShelter", "Wi-FiInShelter"];
const KIND_ORDER = ["школа", "дошкільний заклад", "позашкільний заклад"];
const MIN_INSTITUTIONS = 10;
const LVIV = "Львівська";
const ROWS_LIMIT = 100;
const FIGURE_TITLES = {
  "internet_by_institution_kind.png": "Частка закладів з інтернетом в укритті за типом закладу",
  "shelter_type_by_institution_kind.png": "Тип укриття за типом закладу",
  "community_internet_share.png": "Розподіл громад за часткою укриттів з інтернетом",
  "speed_by_ownership_and_wifi.png": "Середня швидкість інтернету за формою власності та Wi-Fi",
};

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const number = (value, digits = 1) =>
  value == null || Number.isNaN(value)
    ? "—"
    : value.toLocaleString("uk-UA", { minimumFractionDigits: digits, maximumFractionDigits: digits });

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

function table(headers, rows) {
  const head = headers.map((h) => `<th class="border px-2 py-1 text-left">${escapeHtml(h)}</th>`).join("");
  const body = rows
    .map((row) => `<tr>${row.map((cell) => `<td class="border px-2 py-1">${escapeHtml(cell)}</td>`).join("")}</tr>`)
    .join("");
  return `<table class="my-2 border-collapse"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

const heading = (text) => `<h2 class="mb-2 text-lg font-semibold">${escapeHtml(text)}</h2>`;
const subheading = (text) => `<h3 class="mt-4 font-semibold">${escapeHtml(text)}</h3>`;

function overviewView() {
  const communities = new Set(state.clean.map((row) => row.Community)).size;
  return `
    ${heading("Огляд")}
    <p>Аналіз забезпеченості закладів освіти Львівської області укриттями та доступом до інтернету в них.
    Джерело: набір даних Департаменту освіти і науки Львівської ОДА.</p>
    ${table(["Показник", "Значення"], [
      ["Записів у сирих даних (raw_institutions)", state.raw.length],
      ["Записів після очищення (clean_institutions)", state.clean.length],
      ["Видалено під час очищення", state.raw.length - state.clean.length],
      ["Громад", communities],
      ["Закладів з інтернетом в укритті", percent(internetShare(state.clean))],
    ])}`;
}

function dataView() {
  const kinds = KIND_ORDER.map((kind) => `<option>${escapeHtml(kind)}</option>`).join("");
  return `
    ${heading("Дані")}
    <div class="my-2 flex gap-2">
      <input id="search" class="w-80 border px-2 py-1" placeholder="Пошук за громадою або назвою закладу">
      <select id="kind" class="border px-2 py-1"><option value="">Усі типи закладів</option>${kinds}</select>
    </div>
    <div id="data-table"></div>`;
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
  const note = rows.length > shown.length ? `, показано перші ${shown.length}` : "";
  document.getElementById("data-table").innerHTML = `
    <p>Знайдено: ${rows.length}${note}</p>
    ${table(
      ["Громада", "Заклад", "Тип", "Власність", "Укриття", "Інтернет", "Wi-Fi", "Швидкість, Мбіт/с"],
      shown.map((row) => [
        row.Community,
        row.School,
        row.InstitutionKind,
        row.Ownership,
        row.AvailabilityOfShelter,
        row.InternetInShelter,
        row["Wi-FiInShelter"],
        row.SpeedOfTrafficInTheShelter ?? "—",
      ]),
    )}`;
}

function qualityView() {
  const columns = Object.keys(state.raw[0] ?? {});
  const missing = columns
    .map((column) => [column, state.raw.filter((row) => row[column] == null).length])
    .filter(([, count]) => count > 0);

  const seen = new Set();
  let duplicates = 0;
  for (const row of state.raw) {
    const key = JSON.stringify(row);
    if (seen.has(key)) duplicates += 1;
    else seen.add(key);
  }

  const notNumeric = state.raw.filter((row) => {
    const value = row.SpeedOfTrafficInTheShelter;
    return value != null && Number.isNaN(Number(String(value).replace(",", ".")));
  }).length;
  const conflicts = state.clean.filter(
    (row) => row.InternetInShelter === "ні" && row.SpeedOfTrafficInTheShelter > 0,
  ).length;

  const variants = CHECKED_COLUMNS.map(
    (column) => `
      ${subheading(column)}
      <div class="flex gap-8">
        ${table(["До очищення", "Записів"], countValues(state.raw, column))}
        ${table(["Після очищення", "Записів"], countValues(state.clean, column))}
      </div>`,
  ).join("");

  return `
    ${heading("Якість даних")}
    ${table(["Перевірка", "Результат"], [
      ["Записів до очищення", state.raw.length],
      ["Записів після очищення", state.clean.length],
      ["Видалено під час очищення", state.raw.length - state.clean.length],
      ["Повні дублікати в сирих даних", duplicates],
      ["Нечислові значення швидкості", notNumeric],
      ["Суперечності «інтернету немає, але швидкість > 0»", conflicts],
    ])}
    ${subheading("Пропущені значення в сирих даних")}
    ${table(["Колонка", "Пропусків"], missing)}
    ${subheading("Варіанти значень до і після очищення")}
    ${variants}`;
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
      .map(([name, rows]) => [name, mean(rows.map((row) => row.SpeedOfTrafficInTheShelter)), rows.length])
      .sort((a, b) => b[1] - a[1]);
  const byOwnership = speedBy("Ownership");
  const byWifi = speedBy("Wi-FiInShelter", "не вказано");
  const speedOf = (list, name) => list.find(([n]) => n === name)?.[1] ?? NaN;
  const h3 = verdict([
    speedOf(byOwnership, "Приватна") > speedOf(byOwnership, "Комунальна"),
    speedOf(byWifi, "так") > speedOf(byWifi, "ні"),
  ]);

  const speedRows = (list) => list.map(([name, value, count]) => [name, number(value), count]);

  return `
    ${heading("Гіпотези")}
    ${table(["Гіпотеза", "Результат"], [
      ["H1. У школах інтернет в укриттях є частіше, ніж у дошкільних і позашкільних закладах", h1],
      ["H2. Розрив між громадами значний, а Львівська громада вища за середнє по області", h2],
      ["H3. У приватних закладах і в укриттях з Wi-Fi швидкість інтернету вища", h3],
    ])}

    ${subheading(`H1 — ${h1}`)}
    ${table(["Тип закладу", "Інтернет в укритті"], byKind.map(([kind, share]) => [kind, percent(share)]))}

    ${subheading(`H2 — ${h2}`)}
    ${table(["Показник", "Значення"], [
      [`Громад із щонайменше ${MIN_INSTITUTIONS} закладами`, compared.length],
      ["Найнижча частка", percent(lowest)],
      ["Медіана", percent(median(shares))],
      ["Найвища частка", percent(highest)],
      ["Середнє по області", percent(oblast)],
      ["Львівська громада", percent(lviv)],
    ])}
    <p class="mt-2">Громади з найнижчою часткою:</p>
    ${table(["Громада", "Закладів", "Інтернет в укритті"], compared.slice(0, 5).map((c) => [c.name, c.count, percent(c.share)]))}

    ${subheading(`H3 — ${h3}`)}
    <div class="flex gap-8">
      ${table(["Форма власності", "Середня швидкість, Мбіт/с", "Закладів"], speedRows(byOwnership))}
      ${table(["Wi-Fi в укритті", "Середня швидкість, Мбіт/с", "Закладів"], speedRows(byWifi))}
    </div>`;
}

function chartsView() {
  if (!state.figures.length) {
    return `${heading("Графіки")}<p>Графіків ще немає. Запустіть модуль visualization.</p>`;
  }
  const figures = state.figures
    .map(
      (name) => `
        <figure class="mb-6">
          <img src="/figures/${encodeURIComponent(name)}" alt="${escapeHtml(FIGURE_TITLES[name] ?? name)}" class="max-w-3xl border">
          <figcaption class="mt-1">${escapeHtml(FIGURE_TITLES[name] ?? name)}</figcaption>
        </figure>`,
    )
    .join("");
  return `${heading("Графіки")}${figures}`;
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
    link.classList.toggle("font-bold", link.getAttribute("href") === `#${name}`);
  });
  if (name === "data") {
    document.getElementById("search").addEventListener("input", updateDataTable);
    document.getElementById("kind").addEventListener("change", updateDataTable);
    updateDataTable();
  }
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
    document.getElementById("app").innerHTML = `<p class="text-red-700">Не вдалося завантажити дані: ${escapeHtml(error.message)}</p>`;
  }
}

start();
