const root = document.documentElement;
const theme = document.querySelector("#theme");
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
let preferredTheme;
try {
  preferredTheme = localStorage.getItem("portfolio-theme");
} catch {
  // Storage may be disabled in private or local previews.
}

function renderTheme() {
  const validPreference = preferredTheme === "light" || preferredTheme === "dark";
  root.dataset.theme = validPreference ? preferredTheme : (systemTheme.matches ? "dark" : "light");
  theme.textContent = root.dataset.theme === "dark" ? "Light mode" : "Dark mode";
}

renderTheme();
theme.hidden = false;
theme.addEventListener("click", () => {
  preferredTheme = root.dataset.theme === "dark" ? "light" : "dark";
  renderTheme();
  try {
    localStorage.setItem("portfolio-theme", preferredTheme);
  } catch {
    // The preference remains active for the current visit.
  }
});
systemTheme.addEventListener("change", renderTheme);

const menu = document.querySelector("#menu");
const nav = document.querySelector("#navigation");
const mobile = matchMedia("(max-width: 650px)");
const navLinks = [...nav.querySelectorAll("a")];
const sections = navLinks.map((link) => document.querySelector(link.hash));

function setMenu(open) {
  menu.hidden = !mobile.matches;
  nav.hidden = mobile.matches && !open;
  menu.setAttribute("aria-expanded", String(mobile.matches && open));
}

setMenu(false);
mobile.addEventListener("change", () => setMenu(false));
menu.addEventListener("click", () => setMenu(nav.hidden));
navLinks.forEach((link, index) => {
  link.addEventListener("click", () => {
    if (mobile.matches) {
      sections[index].tabIndex = -1;
      sections[index].focus({ preventScroll: true });
      setMenu(false);
    }
  });
});
nav.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mobile.matches) {
    menu.focus();
    setMenu(false);
  }
});

const header = document.querySelector(".site-header");
let framePending = false;
function updateScroll() {
  framePending = false;
  const available = root.scrollHeight - innerHeight;
  const progress = available > 0 ? Math.min(1, Math.max(0, scrollY / available)) : 0;
  root.style.setProperty("--progress", progress);
  // Match the reading position with the section under the sticky header.
  const readingLine = header.getBoundingClientRect().bottom + 65;
  const visibleIndex = sections.findLastIndex((section) => section.getBoundingClientRect().top <= readingLine);
  const active = progress >= .99 ? sections.length - 1 : Math.max(0, visibleIndex);
  navLinks.forEach((link, index) => {
    if (index === active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
function scheduleScrollUpdate() {
  if (!framePending) {
    framePending = true;
    requestAnimationFrame(updateScroll);
  }
}
updateScroll();
addEventListener("scroll", scheduleScrollUpdate, { passive: true });
addEventListener("resize", scheduleScrollUpdate);
new ResizeObserver(scheduleScrollUpdate).observe(document.querySelector("main"));

// Load the supplied portrait while keeping the monogram as a fallback.
const portrait = document.querySelector(".profile-image");
portrait.addEventListener("load", () => {
  portrait.hidden = false;
  document.querySelector(".portrait-fallback").hidden = true;
}, { once: true });
portrait.src = portrait.dataset.image;

const cvLink = document.querySelector(".cv-link");
// GitHub Pages serves a 404 for a missing asset. File previews may block fetch.
if (location.protocol !== "file:") {
  fetch(cvLink.href, { method: "HEAD" }).then((response) => {
    if (!response.ok || response.headers.get("content-type")?.includes("text/html")) {
      cvLink.hidden = true;
      document.querySelector(".cv-fallback").hidden = false;
    }
  }).catch(() => {
    cvLink.hidden = true;
    document.querySelector(".cv-fallback").hidden = false;
  });
}

const copy = document.querySelector("#copy-email");
const status = document.querySelector("#copy-status");
const email = document.querySelector('a[href^="mailto:"]').pathname;
copy.hidden = false;
copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(email);
    status.textContent = "Email address copied.";
  } catch {
    status.textContent = email;
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(status);
    selection?.removeAllRanges();
    selection?.addRange(range);
  }
});

// Filter the existing skills list. All categories remain readable without JavaScript.
const skillControls = document.querySelector(".skill-controls");
const skillGroups = [...document.querySelectorAll("[data-skill-group]")];
skillControls.hidden = false;
skillControls.addEventListener("click", event => {
  const button = event.target.closest("[data-skill-filter]");
  if (!button) return;
  for (const choice of skillControls.querySelectorAll("button")) {
    choice.setAttribute("aria-pressed", String(choice === button));
  }
  for (const group of skillGroups) {
    group.hidden = button.dataset.skillFilter !== "all" && group.dataset.skillGroup !== button.dataset.skillFilter;
  }
});

const projectControls = document.querySelector(".project-controls");
const projects = [...document.querySelectorAll(".project-list .project")];
projectControls.hidden = false;
projectControls.addEventListener("click", event => {
  const button = event.target.closest("[data-project-filter]");
  if (!button) return;
  for (const choice of projectControls.querySelectorAll("button")) {
    choice.setAttribute("aria-pressed", String(choice === button));
  }
  const filter = button.dataset.projectFilter;
  for (const project of projects) {
    const category = project.querySelector("[data-open-report]") ? "dashboard" : "research";
    project.hidden = filter !== "all" && filter !== category;
  }
});

// Draw a coordinate field that highlights points near the pointer.
const canvas = document.querySelector("#hero-network");
const context = canvas.getContext("2d");
if (context) {
  const hero = canvas.parentElement;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let points = [];
  let pointer = null;
  let width, height, ink;
  let pending = false;

  function drawNetwork() {
    pending = false;
    context.clearRect(0, 0, width, height);
    context.strokeStyle = ink;
    context.fillStyle = ink;
    for (const [index, point] of points.entries()) {
      const nearby = pointer ? Math.hypot(point.x - pointer.x, point.y - pointer.y) < 120 : false;
      for (const neighbor of points.slice(index + 1)) {
        const distance = Math.hypot(point.x - neighbor.x, point.y - neighbor.y);
        if (distance > 135) continue;
        context.globalAlpha = (1 - distance / 135) * (nearby ? .35 : .14);
        context.beginPath();
        context.moveTo(point.x, point.y);
        context.lineTo(neighbor.x, neighbor.y);
        context.stroke();
      }
      context.globalAlpha = nearby ? .53 : .22;
      context.beginPath();
      context.arc(point.x, point.y, nearby ? 2.8 : 1.6, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function scheduleNetwork() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(drawNetwork);
  }

  function sizeNetwork() {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    ink = getComputedStyle(hero).getPropertyValue("--navy").trim() || "#223b59";
    // A repeatable offset grid gives a quieter texture than random motion.
    points = Array.from({ length: 42 }, (_, index) => ({
      x: width * (.06 + ((index * 37) % 97) / 104),
      y: height * (.05 + ((index * 53) % 89) / 100)
    }));
    scheduleNetwork();
  }

  hero.addEventListener("pointermove", event => {
    if (reducedMotion.matches || event.pointerType === "touch") return;
    const bounds = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    scheduleNetwork();
  });
  function clearPointer() {
    pointer = null;
    scheduleNetwork();
  }
  reducedMotion.addEventListener("change", clearPointer);
  hero.addEventListener("pointerleave", clearPointer);
  new ResizeObserver(sizeNetwork).observe(hero);
  new MutationObserver(sizeNetwork).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  sizeNetwork();
}
