const STORAGE_KEY = "task-meter-entries-v1";
const THEME_KEY = "task-meter-theme-v1";
const EXPORT_KEY = "task-meter-last-export-v1";
const APP_VERSION = "1.0.0";

const effortLabels = {
  1: "Light",
  2: "Routine",
  3: "Focused",
  4: "Demanding",
  5: "Intense"
};

const presets = [
  { task: "Focused Work", category: "Work", minutes: 30, effort: 3, outcome: "Progress made", label: "Focused Work", sub: "30 min · focused" },
  { task: "Email / Messages", category: "Admin", minutes: 15, effort: 2, outcome: "Completed", label: "Email / Messages", sub: "15 min · routine" },
  { task: "Household Reset", category: "Household", minutes: 20, effort: 2, outcome: "Completed", label: "Household Reset", sub: "20 min · routine" },
  { task: "Errand", category: "Errand", minutes: 30, effort: 2, outcome: "Completed", label: "Errand", sub: "30 min · routine" },
  { task: "Dog Care", category: "Other", minutes: 15, effort: 2, outcome: "Completed", label: "Dog Care", sub: "15 min · routine" },
  { task: "Project Build", category: "Work", minutes: 45, effort: 4, outcome: "Progress made", label: "Project Build", sub: "45 min · demanding" },
  { task: "Yard / Farm Work", category: "Household", minutes: 45, effort: 3, outcome: "Progress made", label: "Yard / Farm", sub: "45 min · focused" },
  { task: "Relationship Logistics", category: "Other", minutes: 15, effort: 3, outcome: "Progress made", label: "Relationship Logistics", sub: "15 min · focused" }
];

const els = {
  localDateLabel: document.getElementById("localDateLabel"),
  timezoneLabel: document.getElementById("timezoneLabel"),
  batteryValue: document.getElementById("batteryValue"),
  todayCount: document.getElementById("todayCount"),
  todayLoad: document.getElementById("todayLoad"),
  todayMinutes: document.getElementById("todayMinutes"),
  todayVariety: document.getElementById("todayVariety"),
  thresholdStatus: document.getElementById("thresholdStatus"),
  thresholdNote: document.getElementById("thresholdNote"),
  loadBar: document.getElementById("loadBar"),
  form: document.getElementById("entryForm"),
  entryId: document.getElementById("entryId"),
  task: document.getElementById("task"),
  minutes: document.getElementById("minutes"),
  effort: document.getElementById("effort"),
  outcome: document.getElementById("outcome"),
  date: document.getElementById("date"),
  time: document.getElementById("time"),
  note: document.getElementById("note"),
  resetBtn: document.getElementById("resetBtn"),
  presetGrid: document.getElementById("presetGrid"),
  categoryBreakdown: document.getElementById("categoryBreakdown"),
  effortBreakdown: document.getElementById("effortBreakdown"),
  dateFilter: document.getElementById("dateFilter"),
  entriesList: document.getElementById("entriesList"),
  entryTemplate: document.getElementById("entryTemplate"),
  entryCountLabel: document.getElementById("entryCountLabel"),
  exportBtn: document.getElementById("exportBtn"),
  importFile: document.getElementById("importFile"),
  clearAllBtn: document.getElementById("clearAllBtn"),
  themeToggle: document.getElementById("themeToggle"),
  lastExportLabel: document.getElementById("lastExportLabel")
};

let entries = loadEntries();
let selectedCategory = "Work";

initialize();

function initialize() {
  applyTheme();
  setDateTimeDefault();
  renderPresets();
  renderLastExport();
  renderAll();

  document.querySelectorAll("[data-category]").forEach((button) => {
    button.addEventListener("click", () => setCategory(button.dataset.category));
  });

  els.form.addEventListener("submit", handleSubmit);
  els.resetBtn.addEventListener("click", resetForm);
  els.dateFilter.addEventListener("change", renderAll);
  els.exportBtn.addEventListener("click", exportData);
  els.importFile.addEventListener("change", importData);
  els.clearAllBtn.addEventListener("click", clearAll);
  els.themeToggle.addEventListener("click", toggleTheme);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("service-worker.js").then((registration) => registration.update()).catch(console.error);
    });
  }
}

function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Could not load entries", error);
    return [];
  }
}

function saveEntries() { localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); }
function nowLocalDateKey() { return toLocalDateKey(new Date()); }
function toLocalDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
function toLocalTime(date) {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}
function normalizeMinutes(value) {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? Math.round(num * 10) / 10 : 0;
}
function formatMinutesLabel(minutes) {
  const clean = normalizeMinutes(minutes);
  return clean ? `${clean} min` : "0 min";
}
function localDateFromKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}
function formatDateLabel(key) {
  const date = localDateFromKey(key);
  return new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(date);
}
function yesterdayKey() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return toLocalDateKey(date);
}
function setDateTimeDefault() {
  const now = new Date();
  els.date.value = toLocalDateKey(now);
  els.time.value = toLocalTime(now);
}
function setCategory(category) {
  selectedCategory = category;
  document.querySelectorAll("[data-category]").forEach((button) => button.classList.toggle("selected", button.dataset.category === category));
}
function createEntry(overrides = {}) {
  const now = new Date();
  const minutes = normalizeMinutes(overrides.minutes ?? els.minutes.value);
  const effort = Number(overrides.effort ?? els.effort.value);
  const dateKey = overrides.dateKey || els.date.value || nowLocalDateKey();
  const time = overrides.time || els.time.value || toLocalTime(now);
  const task = (overrides.task ?? els.task.value).trim() || selectedCategory || "Task";

  return {
    id: overrides.id || crypto.randomUUID(),
    dateKey,
    time,
    task,
    category: overrides.category || selectedCategory,
    minutes,
    durationLabel: formatMinutesLabel(minutes),
    effort,
    effortLabel: effortLabels[effort] || "Focused",
    outcome: overrides.outcome || els.outcome.value,
    note: (overrides.note ?? els.note.value).trim(),
    load: minutes * effort,
    createdAt: overrides.createdAt || now.toISOString(),
    updatedAt: now.toISOString(),
    localTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Local"
  };
}
function handleSubmit(event) {
  event.preventDefault();
  const enteredMinutes = normalizeMinutes(els.minutes.value);
  if (!enteredMinutes) {
    showToast("Enter task minutes.");
    els.minutes.focus();
    return;
  }
  const existingId = els.entryId.value || null;
  const entry = createEntry({ id: existingId || undefined, createdAt: existingId ? entries.find(e => e.id === existingId)?.createdAt : undefined });
  if (existingId) {
    entries = entries.map((item) => item.id === existingId ? entry : item);
    showToast("Task updated.");
  } else {
    entries.unshift(entry);
    showToast("Task saved.");
  }
  saveEntries();
  resetForm();
  renderAll();
}
function addPreset(preset) {
  const entry = createEntry(preset);
  entries.unshift(entry);
  saveEntries();
  renderAll();
  showToast(`${preset.label} saved.`);
}
function resetForm() {
  els.form.reset();
  els.entryId.value = "";
  els.task.value = "";
  els.minutes.value = "";
  setCategory("Work");
  setDateTimeDefault();
}
function getEntriesForFilter() {
  const filter = els.dateFilter.value;
  if (filter === "today") return entries.filter((entry) => entry.dateKey === nowLocalDateKey());
  if (filter === "yesterday") return entries.filter((entry) => entry.dateKey === yesterdayKey());
  return [...entries];
}
function getTodayEntries() { return entries.filter((entry) => entry.dateKey === nowLocalDateKey()); }
function summarize(list) {
  return list.reduce((acc, entry) => {
    acc.count += 1;
    acc.load += Number(entry.load || 0);
    acc.minutes += Number(entry.minutes || 0);
    acc.categories.add(entry.category || "Task");
    return acc;
  }, { count: 0, load: 0, minutes: 0, categories: new Set() });
}
function renderAll() { renderToday(); renderBreakdowns(); renderEntries(); }
function renderToday() {
  const todayKey = nowLocalDateKey();
  const today = getTodayEntries();
  const totals = summarize(today);
  const capacity = Math.max(0, Math.round(100 - (totals.load / 7)));

  els.localDateLabel.textContent = formatDateLabel(todayKey);
  els.timezoneLabel.textContent = `Day boundary uses this device’s local timezone: ${Intl.DateTimeFormat().resolvedOptions().timeZone || "Local"}`;
  els.todayCount.textContent = totals.count;
  els.todayLoad.textContent = Math.round(totals.load);
  els.todayMinutes.textContent = Math.round(totals.minutes);
  els.todayVariety.textContent = totals.categories.size;
  els.batteryValue.textContent = `${capacity}%`;
  els.loadBar.style.width = `${Math.min(100, totals.load / 5)}%`;

  const status = getTaskStatus(totals.load, totals.count, totals.categories.size);
  els.thresholdStatus.textContent = status.title;
  els.thresholdNote.textContent = status.note;
}
function getTaskStatus(load, count, domains) {
  if (load >= 500) return { title: "Exceptional Output", note: "Very high execution load. Build in recovery and closure." };
  if (load >= 300) return { title: "High Output", note: "Strong task throughput across the day." };
  if (load >= 150) return { title: "Productive", note: domains >= 2 ? "Good execution with domain coverage." : "Good focused execution today." };
  if (load >= 60 || count >= 2) return { title: "Maintenance", note: "Useful baseline activity. A focused session could raise the day." };
  if (load > 0) return { title: "Started", note: "Task momentum has begun." };
  return { title: "Stalled", note: "No task sessions logged yet today." };
}
function renderPresets() {
  els.presetGrid.innerHTML = "";
  presets.forEach((preset) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "preset-btn";
    button.innerHTML = `<strong>${escapeHTML(preset.label)}</strong><span>${escapeHTML(preset.sub)}</span>`;
    button.addEventListener("click", () => addPreset(preset));
    els.presetGrid.appendChild(button);
  });
}
function renderBreakdowns() {
  const today = getTodayEntries();
  renderBarList(els.categoryBreakdown, groupBy(today, "category"));
  renderBarList(els.effortBreakdown, groupByEffort(today));
}
function groupBy(list, key) {
  const grouped = new Map();
  list.forEach((entry) => {
    const label = entry[key] || "Unknown";
    const current = grouped.get(label) || { label, count: 0, load: 0 };
    current.count += 1;
    current.load += Number(entry.load || 0);
    grouped.set(label, current);
  });
  return [...grouped.values()].sort((a, b) => b.load - a.load);
}
function groupByEffort(list) {
  const grouped = new Map();
  list.forEach((entry) => {
    const label = `${entry.effort || 0} · ${entry.effortLabel || effortLabels[entry.effort] || "Unknown"}`;
    const current = grouped.get(label) || { label, count: 0, load: 0 };
    current.count += 1;
    current.load += Number(entry.load || 0);
    grouped.set(label, current);
  });
  return [...grouped.values()].sort((a, b) => b.load - a.load);
}
function renderBarList(container, rows) {
  container.innerHTML = "";
  if (!rows.length) { container.innerHTML = `<div class="empty">No entries yet today.</div>`; return; }
  const max = Math.max(...rows.map((row) => row.load), 1);
  rows.slice(0, 8).forEach((row) => {
    const item = document.createElement("div");
    item.className = "bar-row";
    item.innerHTML = `
      <div class="bar-top"><strong>${escapeHTML(row.label)}</strong><span>${row.count} · ${Math.round(row.load)} load</span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.max(4, (row.load / max) * 100)}%"></div></div>
    `;
    container.appendChild(item);
  });
}
function renderEntries() {
  const list = getEntriesForFilter().sort((a, b) => `${b.dateKey || ""}T${b.time || "00:00"}`.localeCompare(`${a.dateKey || ""}T${a.time || "00:00"}`));
  els.entriesList.innerHTML = "";
  els.entryCountLabel.textContent = `${list.length} ${list.length === 1 ? "entry" : "entries"}${els.dateFilter.value === "all" ? "" : " shown"}`;
  if (!list.length) { els.entriesList.innerHTML = `<div class="empty">No task sessions logged for this view.</div>`; return; }
  list.forEach((entry) => {
    const node = els.entryTemplate.content.firstElementChild.cloneNode(true);
    node.querySelector(".entry-title").textContent = `${entry.task} · ${entry.category}`;
    node.querySelector(".entry-meta").textContent = `${entry.dateKey} ${entry.time || ""} · ${entry.outcome} · ${entry.durationLabel || `${entry.minutes} min`} · effort ${entry.effort}`;
    const note = node.querySelector(".entry-note");
    note.textContent = entry.note || "";
    note.hidden = !entry.note;
    node.querySelector(".score-pill").textContent = Math.round(entry.load || 0);
    node.querySelector(".edit-entry").addEventListener("click", () => editEntry(entry.id));
    node.querySelector(".duplicate-entry").addEventListener("click", () => duplicateEntry(entry.id));
    node.querySelector(".delete-entry").addEventListener("click", () => deleteEntry(entry.id));
    els.entriesList.appendChild(node);
  });
}
function editEntry(id) {
  const entry = entries.find((item) => item.id === id);
  if (!entry) return;
  els.entryId.value = entry.id;
  els.task.value = entry.task;
  setCategory(entry.category || "Other");
  els.minutes.value = String(entry.minutes ?? "");
  els.effort.value = String(entry.effort);
  els.outcome.value = entry.outcome || "Progress made";
  els.date.value = entry.dateKey || nowLocalDateKey();
  els.time.value = entry.time || toLocalTime(new Date());
  els.note.value = entry.note || "";
  document.querySelector(".quick-panel").scrollIntoView({ behavior: "smooth", block: "start" });
}
function duplicateEntry(id) {
  const entry = entries.find((item) => item.id === id);
  if (!entry) return;
  const clone = { ...entry, id: crypto.randomUUID(), dateKey: nowLocalDateKey(), time: toLocalTime(new Date()), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  entries.unshift(clone); saveEntries(); renderAll(); showToast("Task duplicated for today.");
}
function deleteEntry(id) { entries = entries.filter((item) => item.id !== id); saveEntries(); renderAll(); showToast("Task deleted."); }
function exportData() {
  const exportedAt = new Date().toISOString();
  const payload = { app: "Task Meter", version: APP_VERSION, exportedAt, localDateAtExport: nowLocalDateKey(), localTimeAtExport: toLocalTime(new Date()), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Local", entries };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `task-meter-export-${nowLocalDateKey()}.json`;
  link.click();
  URL.revokeObjectURL(url);
  localStorage.setItem(EXPORT_KEY, exportedAt);
  renderLastExport();
  showToast(`Exported ${entries.length} ${entries.length === 1 ? "entry" : "entries"}.`);
}
function importData(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      const importedEntries = Array.isArray(parsed) ? parsed : parsed.entries;
      if (!Array.isArray(importedEntries)) throw new Error("No entries array found.");
      const existing = new Set(entries.map((entry) => entry.id));
      const added = [];
      importedEntries.map(normalizeImportedEntry).forEach((entry) => {
        if (!existing.has(entry.id)) { added.push(entry); existing.add(entry.id); }
      });
      entries = [...added, ...entries];
      saveEntries(); renderAll(); showToast(`Import complete. Added ${added.length} ${added.length === 1 ? "entry" : "entries"}.`);
    } catch (error) { showToast("Import failed. Check JSON format."); console.error(error); }
  };
  reader.readAsText(file);
  event.target.value = "";
}
function normalizeImportedEntry(entry) {
  const minutes = normalizeMinutes(entry.minutes || entry.duration || 0);
  const effort = Number(entry.effort || entry.intensity || 1);
  return {
    id: entry.id || crypto.randomUUID(),
    dateKey: entry.dateKey || nowLocalDateKey(),
    time: entry.time || "",
    task: entry.task || entry.activity || entry.type || "Task",
    category: entry.category || entry.type || "Other",
    minutes,
    durationLabel: entry.durationLabel || formatMinutesLabel(minutes),
    effort,
    effortLabel: entry.effortLabel || effortLabels[effort] || "Light",
    outcome: entry.outcome || "Progress made",
    note: entry.note || "",
    load: Number(entry.load || minutes * effort),
    createdAt: entry.createdAt || new Date().toISOString(),
    updatedAt: entry.updatedAt || new Date().toISOString(),
    localTimezone: entry.localTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone || "Local"
  };
}
function clearAll() {
  if (!confirm("Clear all Task Meter entries from this device?")) return;
  entries = []; saveEntries(); renderAll(); showToast("All entries cleared.");
}
function applyTheme() {
  const theme = localStorage.getItem(THEME_KEY) || "light";
  document.body.classList.toggle("dark", theme === "dark");
  els.themeToggle.textContent = theme === "dark" ? "◐" : "☼";
}
function toggleTheme() {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  els.themeToggle.textContent = isDark ? "◐" : "☼";
}
function renderLastExport() {
  const stamp = localStorage.getItem(EXPORT_KEY);
  els.lastExportLabel.textContent = stamp ? `Last export: ${stamp.slice(0,10)} ${stamp.slice(11,16)}` : "Last export: never";
}
function showToast(message) {
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2200);
}
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
}
