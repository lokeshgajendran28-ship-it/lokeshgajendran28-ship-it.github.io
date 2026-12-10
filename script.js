const root = document.documentElement;
const theme = document.querySelector("#theme");

function setTheme(value) {
  root.dataset.theme = value;
  theme.textContent = value === "dark" ? "Light mode" : "Dark mode";
}

try {
  setTheme(localStorage.getItem("portfolio-theme") === "light" ? "light" : "dark");
} catch {
  setTheme("dark");
}
theme.hidden = false;
theme.addEventListener("click", () => {
  setTheme(root.dataset.theme === "dark" ? "light" : "dark");
  try {
    localStorage.setItem("portfolio-theme", root.dataset.theme);
  } catch {
    // The theme still applies for this visit.
  }
});

const menu = document.querySelector("#menu");
const nav = document.querySelector("#navigation");
const navLinks = [...nav.querySelectorAll("a")];
const mobile = matchMedia("(max-width: 900px)");

function setMenu(open) {
  menu.hidden = !mobile.matches;
  nav.hidden = mobile.matches && !open;
  menu.setAttribute("aria-expanded", String(!nav.hidden && mobile.matches));
}
setMenu(false);
mobile.addEventListener("change", () => setMenu(false));
menu.addEventListener("click", () => setMenu(nav.hidden));
nav.addEventListener("click", event => {
  const link = event.target.closest("a");
  if (!link || !mobile.matches) return;
  setMenu(false);
  if (link.pathname === location.pathname) {
    const destination = document.getElementById(link.hash.slice(1));
    if (destination) {
      destination.tabIndex = -1;
      destination.focus({ preventScroll: true });
    }
  }
});
nav.addEventListener("keydown", event => {
  if (event.key === "Escape" && mobile.matches) {
    menu.focus();
    setMenu(false);
  }
});

const career = document.querySelector(".career");
if (career) {
  const entries = [...career.children];
  const sections = navLinks.map(link => document.getElementById(link.hash.slice(1)));
  const header = document.querySelector(".site-header");
  let frame;
  function updateScroll() {
    frame = undefined;
    const line = Math.max(header.getBoundingClientRect().bottom + 30, innerHeight * .42);
    const timeline = career.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (line - timeline.top) / timeline.height));
    career.style.setProperty("--career-progress", progress);
    const current = entries.findLast(entry => entry.getBoundingClientRect().top <= line);
    entries.forEach(entry => entry.classList.toggle("career-current", entry === current));
    const index = root.scrollHeight - scrollY - innerHeight <= 2
      ? sections.length - 1
      : sections.findLastIndex(section => section.getBoundingClientRect().top <= line);
    navLinks.forEach((link, i) => {
      if (i === index) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  function scheduleScroll() {
    if (frame === undefined) frame = requestAnimationFrame(updateScroll);
  }
  addEventListener("scroll", scheduleScroll, { passive: true });
  addEventListener("resize", scheduleScroll);
  new ResizeObserver(scheduleScroll).observe(document.querySelector("main"));
  updateScroll();
}

const copy = document.querySelector("#copy-email");
if (copy) {
  const status = document.querySelector("#copy-status");
  const email = document.querySelector('a[href^="mailto:"]').pathname;
  copy.hidden = false;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(email);
      status.textContent = "Email address copied.";
    } catch {
      status.textContent = email;
      const selection = getSelection();
      const range = document.createRange();
      range.selectNodeContents(status);
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
  });
}

const command = document.querySelector("#command");
if (command) {
  const launcher = document.querySelector("#launch-command");
  const query = command.querySelector("#command-search");
  const resultList = command.querySelector("#command-results");
  const cv = document.querySelector(".cv-link");
  const projectLinks = [...document.querySelectorAll(".project-link")];
  const destinations = [
    { label: "Home", url: "#home" },
    { label: "About me", url: "#about" },
    ...navLinks.map(link => ({ label: link.textContent, url: link.hash })),
    ...projectLinks.map(link => ({ label: link.querySelector("strong").textContent, url: link.getAttribute("href") })),
    ...[...document.querySelectorAll("[data-dashboard]")].map(button => ({
      label: button.textContent + " dashboard", url: "#analytics-lab", button
    })),
    { label: "Download CV", url: cv.getAttribute("href"), download: cv.download }
  ];

  function updateCommands() {
    const tokens = query.value.toLowerCase().trim().split(/\s+/);
    const results = destinations.filter(({ label }) => tokens.every(token => label.toLowerCase().includes(token)));
    resultList.replaceChildren(...results.map(({ label, url, button, download }) => {
      const row = document.createElement("li");
      const link = document.createElement("a");
      link.textContent = label;
      link.href = url;
      if (download) link.download = download;
      link.addEventListener("click", event => {
        command.close();
        button?.click();
        if (!url.startsWith("#")) return;
        event.preventDefault();
        if (location.hash !== url) location.hash = url;
        const destination = document.getElementById(url.slice(1));
        destination.tabIndex = -1;
        destination.focus({ preventScroll: true });
        destination.scrollIntoView();
      });
      row.append(link);
      return row;
    }));
    command.querySelector("#command-empty").hidden = results.length !== 0;
  }

  function openCommand() {
    if (document.querySelector("dialog[open]")) return;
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
      else openCommand();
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
      const next = index + (event.key === "ArrowDown" ? 1 : -1);
      (links[next] ?? query).focus();
    }
  });
}
