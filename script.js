const root = document.documentElement;
const theme = document.querySelector("#theme");
let preferredTheme;
try {
  preferredTheme = localStorage.getItem("portfolio-theme");
} catch {
  // Storage may be disabled in private or local previews.
}

function renderTheme() {
  const validPreference = preferredTheme === "light" || preferredTheme === "dark";
  root.dataset.theme = validPreference ? preferredTheme : "dark";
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

const menu = document.querySelector("#menu");
const nav = document.querySelector("#navigation");
const mobile = matchMedia("(max-width: 900px)");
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
  const active = progress >= .99 ? sections.length - 1 : visibleIndex;
  const career = document.querySelector(".career");
  const entries = [...career.children];
  const timeline = career.getBoundingClientRect();
  const focusLine = Math.max(readingLine, innerHeight * .42);
  const position = Math.min(1, Math.max(0, (focusLine - timeline.top) / timeline.height));
  career.style.setProperty("--career-progress", position);
  const currentEntry = entries.findLast(entry => entry.getBoundingClientRect().top <= focusLine);
  for (const entry of entries) entry.classList.toggle("career-current", entry === currentEntry);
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

const portrait = document.querySelector(".profile-image");
function removeUnavailablePortrait() {
  portrait.closest(".portrait").hidden = true;
}
portrait.addEventListener("error", removeUnavailablePortrait, { once: true });
if (portrait.complete && !portrait.naturalWidth) removeUnavailablePortrait();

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

function revealProject() {
  if (!location.hash.startsWith("#project-")) return;
  const project = document.getElementById(location.hash.slice(1));
  if (!project?.matches(".project")) return;
  if (project.hidden) projectControls.querySelector('[data-project-filter="all"]').click();
  project.open = true;
  project.querySelector("summary").focus({ preventScroll: true });
  project.scrollIntoView();
}
addEventListener("hashchange", revealProject);
revealProject();

const command = document.querySelector("#command");
const launcher = document.querySelector("#launch-command");
const query = command.querySelector("#command-search");
const resultList = command.querySelector("#command-results");
const allCommands = [
  ["Home", "#home"], ["About me", "#about"],
  ...navLinks.map(link => [link.textContent, link.hash]),
  ...projects.map(project => [project.querySelector(".project-heading > span").textContent, "#" + project.id]),
  ...[...document.querySelectorAll(".lab-choices button")].map(button => [button.textContent + " dashboard", "#analytics-lab", button.dataset.dashboard]),
  ["Download CV", cvLink.getAttribute("href")]
];

function updateCommands() {
  const tokens = query.value.toLowerCase().trim().split(/\s+/);
  const links = allCommands.filter(([label]) => tokens.every(token => label.toLowerCase().includes(token)));
  resultList.replaceChildren(...links.map(([label, url, dashboard]) => {
    const row = document.createElement("li");
    const link = document.createElement("a");
    link.textContent = label;
    link.href = url;
    if (url === cvLink.getAttribute("href")) link.download = cvLink.download;
    link.addEventListener("click", event => {
      command.close();
      if (dashboard) document.querySelector('[data-dashboard="' + dashboard + '"]').click();
      if (!url.startsWith("#")) return;
      event.preventDefault();
      if (location.hash !== url) location.hash = url;
      if (url.startsWith("#project-")) {
        revealProject();
      } else {
        const destination = document.getElementById(url.slice(1));
        destination.tabIndex = -1;
        destination.focus({ preventScroll: true });
        destination.scrollIntoView();
      }
    });
    row.append(link);
    return row;
  }));
  command.querySelector("#command-empty").hidden = links.length !== 0;
}

function openCommand() {
  if (command.open) return;
  query.value = "";
  updateCommands();
  command.showModal();
  query.focus();
}
launcher.hidden = false;
launcher.addEventListener("click", openCommand);
command.querySelector("#close-command").addEventListener("click", () => command.close());
query.addEventListener("input", updateCommands);
document.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if (command.open) command.close();
    else if (!document.querySelector("dialog[open]")) openCommand();
  }
});
command.addEventListener("keydown", event => {
  const links = [...resultList.querySelectorAll("a")];
  const index = links.indexOf(document.activeElement);
  if (event.key === "Enter" && event.target === query && links.length) {
    event.preventDefault();
    links[0].click();
  }
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const next = event.key === "ArrowDown" ? index + 1 : index - 1;
    (links[next] ?? query).focus();
  }
});
