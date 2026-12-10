import { dashboards } from "./config.mjs";

const lab = document.querySelector("#analytics-lab");
const report = lab.querySelector("#lab-report");
const choices = [...lab.querySelectorAll("[data-dashboard]")];
const dialog = lab.querySelector("dialog");
const home = report.parentElement;
const expand = report.querySelector("#expand-report");
const filterForm = report.querySelector("form");
const error = report.querySelector("#lab-error");
const output = report.querySelector("#lab-output");
const cache = new Map();
const states = new Map();
let active;
let loaded;
let request = 0;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

async function loadExtract(name) {
  if (!cache.has(name)) {
    const url = new URL("../datasets/" + name + ".json", import.meta.url);
    const response = await fetch(url);
    if (!response.ok) throw new Error("Dataset unavailable: " + name);
    const data = await response.json();
    if (!Array.isArray(data.rows) || !data.rows.length) throw new Error("Dataset empty: " + name);
    cache.set(name, data);
  }
  return cache.get(name);
}

function renderFilters(definition, rows, saved) {
  const fields = definition.filters.map(filter => {
    const label = element("label", filter.label);
    let control;
    if (filter.date) {
      control = element("input");
      control.type = "date";
      const dates = rows[0].map(row => row[0]).filter(Boolean).sort();
      control.min = dates[0] ?? "";
      control.max = dates.at(-1) ?? "";
    } else {
      control = element("select");
      const values = filter.options?.(rows) ?? [...new Set(rows[0].map(row => row[filter.column]))].sort();
      control.add(new Option(filter.all ?? "All", ""));
      values.forEach(value => control.add(new Option(value, value)));
    }
    control.name = filter.id;
    control.value = saved[filter.id] ?? "";
    label.append(control);
    return label;
  });
  const reset = element("button", "Reset filters", "button");
  reset.type = "button";
  reset.addEventListener("click", () => {
    filterForm.reset();
    update();
  });
  filterForm.replaceChildren(...fields, reset);
}

function renderChart(spec) {
  const figure = element("figure", null, "lab-chart");
  const caption = element("figcaption");
  caption.append(element("strong", spec.title), element("small", spec.unit));
  figure.append(caption);
  if (!spec.points.length) {
    figure.append(element("p", "No records for these filters.", "chart-empty"));
    return figure;
  }
  const max = Math.max(1, ...spec.points.map(point => point[1]));
  const list = element("ul", null, spec.points.every(([label]) => /^\d{4}(?:-\d{2})?$/.test(label)) ? "chart-bars chart-time" : "chart-bars");
  const valueReadout = element("p", "Select a bar to inspect its value.", "bar-readout");
  valueReadout.setAttribute("aria-live", "polite");
  for (const [label, value] of spec.points) {
    const row = element("li");
    const button = element("button", null, "bar-button");
    button.type = "button";
    const valueLabel = label + ": " + spec.format(value);
    button.title = valueLabel;
    button.setAttribute("aria-label", valueLabel);
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      list.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-pressed", "true");
      valueReadout.textContent = valueLabel;
    });
    const track = element("span", null, "bar-track");
    const bar = element("span", null, "bar-fill");
    bar.style.setProperty("--bar", (value / max * 100) + "%");
    track.append(bar);
    button.append(element("span", label, "bar-label"), track, element("span", spec.format(value), "bar-value"));
    row.append(button);
    list.append(row);
  }
  figure.append(list, valueReadout);
  return figure;
}

function update() {
  const values = Object.fromEntries(new FormData(filterForm));
  states.set(active, values);
  if (values.start && values.end && values.start > values.end) {
    error.textContent = "Choose an end date on or after the start date.";
    output.hidden = true;
    return;
  }
  if (!filterForm.checkValidity()) {
    error.textContent = "Choose dates within the available dataset range.";
    output.hidden = true;
    return;
  }
  error.textContent = "";
  output.hidden = false;
  const result = dashboards[active].model(loaded, values);
  report.querySelector(".lab-kpis").replaceChildren(...result.kpis.map(metric => {
    const card = element("div", null, "lab-kpi");
    const value = element("dd", metric.value);
    if (metric.note) value.append(element("small", metric.note));
    card.append(element("dt", metric.label), value);
    return card;
  }));
  report.querySelector(".lab-charts").replaceChildren(...result.charts.map(renderChart));
  report.querySelector("#lab-insight").textContent = result.insight;
}

async function show(key) {
  const definition = dashboards[key];
  const version = ++request;
  active = key;
  loaded = undefined;
  for (const button of choices) button.setAttribute("aria-pressed", String(button.dataset.dashboard === key));
  report.querySelector("#report-title").textContent = definition.title;
  report.querySelector("#report-context").textContent = definition.context;
  filterForm.replaceChildren();
  output.hidden = true;
  error.textContent = "Loading data…";
  const method = report.querySelector("#lab-method");
  method.querySelector("p").textContent = definition.method;
  const links = definition.sources.map(([label, url]) => {
    const link = element("a", label);
    link.href = url;
    return link;
  });
  for (const name of definition.files) {
    const link = element("a", "Download " + name + " CSV");
    link.href = new URL("../datasets/" + name + ".csv", import.meta.url);
    link.download = name + ".csv";
    links.push(link);
  }
  method.querySelector(".lab-links").replaceChildren(...links);
  report.querySelector("#lab-vintage").textContent = "";
  try {
    const extracts = await Promise.all(definition.files.map(loadExtract));
    if (version !== request) return;
    loaded = extracts.map(extract => extract.rows);
    report.querySelector("#lab-vintage").textContent = "Extract refreshed " + extracts[0].asOf + ".";
    renderFilters(definition, loaded, states.get(key) ?? {});
    update();
  } catch {
    if (version !== request) return;
    error.textContent = "This dataset could not load. Serve the Portfolio folder over HTTP and verify that the dataset files are present.";
  }
}

filterForm.addEventListener("submit", event => event.preventDefault());
filterForm.addEventListener("change", () => { if (loaded) update(); });
choices.forEach(button => button.addEventListener("click", () => show(button.dataset.dashboard)));
let returnFocus;
function openFullscreen(trigger) {
  returnFocus = trigger;
  dialog.append(report);
  expand.textContent = "Close full-screen view ×";
  dialog.showModal();
  expand.focus();
}

document.querySelectorAll("[data-open-report]").forEach(link => link.addEventListener("click", event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  show(link.dataset.openReport);
  if (link.hasAttribute("data-fullscreen")) {
    event.preventDefault();
    openFullscreen(link);
  }
}));

expand.addEventListener("click", () => {
  if (dialog.open) dialog.close();
  else openFullscreen(expand);
});
dialog.addEventListener("close", () => {
  home.append(report);
  expand.textContent = "Full-screen view ↗";
  returnFocus?.focus();
});

show("ev");
