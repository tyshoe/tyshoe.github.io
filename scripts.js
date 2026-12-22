// ============================================
// Theme toggle
// (initial theme is set by the inline script in
// each page's <head> to avoid a flash of the
// wrong theme before this file loads)
// ============================================

const themeToggle = document.getElementById("theme-toggle");

if (themeToggle) {
  themeToggle.addEventListener("click", function () {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
  });
}

// ============================================
// Highlight the nav link for the current page
// ============================================

// On the root URL ("/") pathname ends with "", so fall back to index.html
let activePageName = window.location.pathname.split("/").pop() || "index.html";

// The ReadStats page sits under Projects
if (activePageName === "readstats.html") activePageName = "projects.html";

document.querySelectorAll("nav a").forEach((link) => {
  const linkPage = link.getAttribute("href").split("/").pop();
  const isCurrent = linkPage === activePageName;
  link.classList.toggle("active", isCurrent);
  if (isCurrent) link.setAttribute("aria-current", "page");
});

// ============================================
// ReadStats totals
// The ReadStats repo publishes these once a day.
// If they can't be loaded, the numbers written in
// the HTML stay.
// ============================================

const totals = document.querySelectorAll("[data-total]");

if (totals.length) {
  fetch("https://raw.githubusercontent.com/tyshoe/ReadStats/stats/community_stats.json")
    .then((response) => (response.ok ? response.json() : Promise.reject()))
    .then((stats) => {
      totals.forEach((el) => {
        const value = stats[el.dataset.total];
        if (Number.isFinite(value)) el.textContent = value.toLocaleString("en-US");
      });
    })
    .catch(() => {});
}

// ============================================
// ReadStats video
// Plays silently while it is on screen. It waits for
// a tap if the visitor prefers less motion or is
// saving data.
// ============================================

document.querySelectorAll("[data-demo]").forEach((demo) => {
  const video = demo.querySelector("video");
  const playButton = demo.querySelector(".demo-play");
  const soundButton = demo.querySelector(".demo-sound");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    (navigator.connection && navigator.connection.saveData);
  let wantsPlay = !calm;

  video.controls = false;
  playButton.hidden = soundButton.hidden = false;

  const play = () => video.play().catch(() => {});

  const showState = () => {
    playButton.classList.toggle("on", !video.paused);
    playButton.setAttribute("aria-label", video.paused ? "Play video" : "Pause video");
    soundButton.classList.toggle("on", !video.muted);
    soundButton.setAttribute("aria-label", video.muted ? "Turn sound on" : "Turn sound off");
  };

  ["play", "pause", "volumechange"].forEach((name) => video.addEventListener(name, showState));

  const togglePlay = () => {
    wantsPlay = video.paused;
    if (wantsPlay) play();
    else video.pause();
  };

  playButton.addEventListener("click", togglePlay);
  video.addEventListener("click", togglePlay);

  // Turning sound on starts the video over, so nothing is missed
  soundButton.addEventListener("click", () => {
    video.muted = !video.muted;
    if (!video.muted) {
      video.currentTime = 0;
      wantsPlay = true;
      play();
    }
  });

  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) video.pause();
    else if (wantsPlay) play();
  }, { threshold: 0.35 }).observe(demo);
});

// ============================================
// ReadStats screenshots: iPhone / iPad switch + arrows
// ============================================

const shotLists = [...document.querySelectorAll(".rs-shots ul")];

if (shotLists.length) {
  const arrows = document.querySelectorAll("[data-step]");
  const current = () => shotLists.find((list) => !list.hidden);

  const updateArrows = () => {
    const list = current();
    const end = list.scrollWidth - list.clientWidth;
    arrows[0].disabled = list.scrollLeft < 8;
    arrows[1].disabled = list.scrollLeft > end - 8;
  };

  document.querySelectorAll("[data-shots]").forEach((button, i, buttons) => {
    button.addEventListener("click", () => {
      buttons.forEach((b) => b.setAttribute("aria-pressed", b === button));
      shotLists.forEach((list) => { list.hidden = list.id !== "shots-" + button.dataset.shots; });
      current().scrollLeft = 0;
      updateArrows();
    });
  });

  arrows.forEach((arrow) => {
    arrow.addEventListener("click", () => {
      const list = current();
      const item = list.querySelector("li").offsetWidth;
      const perPage = Math.max(1, Math.floor(list.clientWidth / item));
      const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      list.scrollBy({ left: arrow.dataset.step * perPage * (item + gap), behavior: calm ? "auto" : "smooth" });
    });
  });

  shotLists.forEach((list) => list.addEventListener("scroll", updateArrows, { passive: true }));
  window.addEventListener("resize", updateArrows);
  updateArrows();
}
