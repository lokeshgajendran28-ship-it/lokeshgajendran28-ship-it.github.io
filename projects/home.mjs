import { evModel } from "./models.mjs";

const hero = document.querySelector(".hero");
const canvas = hero.querySelector("canvas");
const context = canvas.getContext("2d");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
if (context) {
  let width, height, points, pointer, frame;
  let visible = false;

  function draw(time) {
    frame = undefined;
    context.clearRect(0, 0, width, height);
    const positions = points.map(({ x, y, phase }) => {
      const t = motion.matches ? 0 : time * .00035;
      const baseX = x * width + Math.sin(t + phase) * 13;
      const baseY = y * height + Math.cos(t * .8 + phase) * 13;
      const distance = pointer ? Math.hypot(baseX - pointer.x, baseY - pointer.y) : Infinity;
      const pull = .26 * Math.max(0, 1 - distance / 190);
      return {
        x: pull ? baseX + (pointer.x - baseX) * pull : baseX,
        y: pull ? baseY + (pointer.y - baseY) * pull : baseY,
        near: distance < 190
      };
    });
    context.strokeStyle = context.fillStyle = "#69ddff";
    for (const [index, point] of positions.entries()) {
      for (let next = index + 1; next < positions.length; next++) {
        const neighbor = positions[next];
        const distance = Math.hypot(point.x - neighbor.x, point.y - neighbor.y);
        if (distance > 128) continue;
        context.globalAlpha = (1 - distance / 128) * (point.near || neighbor.near ? .52 : .25);
        context.beginPath();
        context.moveTo(point.x, point.y);
        context.lineTo(neighbor.x, neighbor.y);
        context.stroke();
      }
      context.globalAlpha = point.near ? .79 : .45;
      context.beginPath();
      context.arc(point.x, point.y, point.near ? 2.2 : 1.4, 0, 2 * Math.PI);
      context.fill();
    }
    context.globalAlpha = 1;
    if (visible && !motion.matches) schedule();
  }

  function schedule() {
    if (frame === undefined) frame = requestAnimationFrame(draw);
  }

  function size() {
    const bounds = hero.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const density = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    points = Array.from({ length: width < 650 ? 34 : 65 }, (_, i) => ({
      x: (i * .61803398875 + .1) % 1,
      y: (i * .7548776662 + .05) % 1,
      phase: i * 1.7
    }));
    schedule();
  }

  function clearPointer() {
    pointer = undefined;
    hero.classList.remove("grid-active");
    schedule();
  }

  hero.addEventListener("pointermove", event => {
    if (motion.matches || event.pointerType === "touch") return;
    const bounds = hero.getBoundingClientRect();
    pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    hero.style.setProperty("--cursor-x", pointer.x + "px");
    hero.style.setProperty("--cursor-y", pointer.y + "px");
    hero.classList.add("grid-active");
  }, { passive: true });
  hero.addEventListener("pointerleave", clearPointer);
  motion.addEventListener("change", clearPointer);
  new ResizeObserver(size).observe(hero);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule();
  }).observe(hero);
  size();
}

const skills = [
  ["SQL", 24, 21, "At Infosys, I monitored SQL Server databases and assisted with troubleshooting and query optimisation.", "service", "Explore incident metrics"],
  ["Python", 75, 18, "I used Python for feature engineering and model evaluation in the Big Bash League score prediction project.", "bbl", "Read the score prediction case study"],
  ["Power BI", 79, 45, "Power BI is part of my reporting toolkit. The retail analysis illustrates KPI design through revenue, order volume and average order value.", "retail", "Explore the retail analysis"],
  ["Tableau", 80, 72, "Tableau is part of my visualisation toolkit. The EV analysis shows how trends and county comparisons answer different questions.", "ev", "Explore the EV analysis"],
  ["Excel", 48, 86, "Excel is part of my reporting toolkit. The retail case study shows the checks behind summaries by time, category and market.", "retail", "Read the retail case study"],
  ["Cloud", 18, 68, "At Infosys, I supported cloud operations, including AWS storage and migration work.", "service", "Explore IT service analytics"],
  ["Machine Learning", 22, 43, "I compared classification methods and used SHAP to examine feature contributions in my anemia classification project.", "anemia", "Read the classification case study"]
];
const network = document.querySelector(".skill-network");
const graph = network.querySelector(".skill-graph");
const svg = graph.querySelector("svg");
const hub = document.createElement("span");
hub.className = "skill-hub";
hub.textContent = "Applied analytics";
graph.append(hub);
const nodes = skills.map(([name, x, y]) => {
  const edge = document.createElementNS("http://www.w3.org/2000/svg", "line");
  for (const [key, value] of Object.entries({ x1: 50, y1: 50, x2: x, y2: y })) edge.setAttribute(key, value);
  svg.append(edge);
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = name;
  button.dataset.skill = name;
  button.style.left = x + "%";
  button.style.top = y + "%";
  graph.append(button);
  return { button, edge };
});
function selectSkill(index) {
  const [name, , , description, project, label] = skills[index];
  nodes.forEach(({ button, edge }, i) => {
    button.setAttribute("aria-pressed", String(i === index));
    edge.classList.toggle("skill-active", i === index);
  });
  network.querySelector("#skill-name").textContent = name;
  network.querySelector("#skill-experience").textContent = description;
  const link = network.querySelector("#skill-project");
  link.href = "#project-" + project;
  link.textContent = label;
}
nodes.forEach(({ button }, index) => button.addEventListener("click", () => selectSkill(index)));
selectSkill(0);
network.hidden = false;

async function showHeroData() {
  const figure = hero.querySelector(".hero-data");
  try {
    const response = await fetch(new URL("../datasets/ev-history.json", import.meta.url));
    if (!response.ok) return;
    const { rows } = await response.json();
    const [series] = evModel([rows, []], {}).charts;
    const points = series.points.slice(-6);
    if (!points.length) return;
    const max = Math.max(...points.map(([, value]) => value));
    const controls = figure.querySelector(".hero-series");
    const bars = points.map(([year, value], index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = year;
      button.setAttribute("aria-label", year + ": " + series.format(value) + " vehicles");
      button.style.setProperty("--height", (100 * value / max) + "%");
      button.style.setProperty("--delay", (index * 55) + "ms");
      button.addEventListener("click", () => selectYear(index));
      return button;
    });
    function selectYear(index) {
      bars.forEach((bar, i) => bar.setAttribute("aria-pressed", String(i === index)));
      const [year, value] = points[index];
      const month = rows.findLast(([date]) => date.startsWith(year))[0];
      figure.querySelector(".hero-value").textContent = series.format(value) + " vehicles · " + month;
    }
    controls.append(...bars);
    selectYear(bars.length - 1);
    figure.hidden = false;
  } catch {
    // The full dashboard provides dataset diagnostics.
  }
}

showHeroData();
