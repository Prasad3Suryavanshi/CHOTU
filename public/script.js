/* ============================================================
   CHOTU — frontend behaviour
   Share → create code · Use → resolve code · burn after read
   ============================================================ */

const $ = (id) => document.getElementById(id);

const motion = window.Motion;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canAnimate = !reduceMotion && motion && typeof motion.animate === "function";
const spring = { type: "spring", stiffness: 320, damping: 26, mass: 0.7 };

/* ---------- helpers ---------- */

function animate(el, keyframes, options = {}) {
  if (!canAnimate || !el) return Promise.resolve();
  try {
    return motion.animate(el, keyframes, options).finished.catch(() => {});
  } catch {
    return Promise.resolve();
  }
}

function shake(el) {
  if (!el) return;
  if (canAnimate) {
    motion.animate(el, { x: [0, -7, 7, -4, 4, 0] }, { duration: 0.42, ease: "easeOut" });
  } else {
    el.classList.remove("shake");
    void el.offsetWidth;
    el.classList.add("shake");
  }
}

function announce(message) {
  const status = $("status");
  if (status) status.textContent = message;
}

function setLoading(btn, loading, label) {
  if (!btn) return;
  const text = btn.querySelector(".btn-label");
  if (text) {
    if (loading) {
      if (!text.dataset.idle) text.dataset.idle = text.textContent;
      if (label) text.textContent = label;
    } else if (text.dataset.idle) {
      text.textContent = text.dataset.idle;
      delete text.dataset.idle;
    }
  }
  btn.classList.toggle("is-loading", loading);
  btn.disabled = loading;
  btn.setAttribute("aria-busy", String(loading));
}

function showError(el, message, target) {
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  shake(target);
  announce(message);
}

function clearError(el) {
  if (!el) return;
  el.hidden = true;
  el.textContent = "";
}

function formatClock(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/* ============================================================
   Theme (light / dark)
   ============================================================ */

const themeToggle = $("themeToggle");
const themeMeta = document.querySelector('meta[name="theme-color"]');
const themeQuery = window.matchMedia("(prefers-color-scheme: light)");

function currentTheme() {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function applyTheme(theme, persist) {
  document.documentElement.dataset.theme = theme;
  if (themeMeta) {
    themeMeta.setAttribute("content", theme === "light" ? "#eef1f7" : "#06070b");
  }
  if (themeToggle) {
    const next = theme === "light" ? "dark" : "light";
    themeToggle.setAttribute("aria-label", `Switch to ${next} theme`);
    themeToggle.setAttribute("title", `Switch to ${next} theme`);
  }
  if (persist) {
    try {
      localStorage.setItem("chotu-theme", theme);
    } catch {
      /* storage can be unavailable; ignore */
    }
  }
}

// Sync meta/labels with the theme set before paint by the inline script.
applyTheme(currentTheme(), false);

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const next = currentTheme() === "light" ? "dark" : "light";
    applyTheme(next, true);
    animate(themeToggle, { scale: [0.9, 1] }, { duration: 0.25, ease: "easeOut" });
  });
}

// Follow the OS only while the visitor has not made an explicit choice.
themeQuery.addEventListener("change", (event) => {
  let saved = null;
  try {
    saved = localStorage.getItem("chotu-theme");
  } catch {
    /* ignore */
  }
  if (!saved) applyTheme(event.matches ? "light" : "dark", false);
});

/* ============================================================
   Tabs
   ============================================================ */

const tabs = Array.from(document.querySelectorAll(".tab"));
const tabIndicator = $("tabIndicator");

function moveIndicator(tab) {
  if (!tabIndicator) return;
  tabIndicator.style.setProperty("--tab", String(tabs.indexOf(tab)));
}

function activateTab(tab, focus = false) {
  tabs.forEach((candidate) => {
    const selected = candidate === tab;
    candidate.setAttribute("aria-selected", String(selected));
    candidate.tabIndex = selected ? 0 : -1;
    const panel = $(candidate.getAttribute("aria-controls"));
    if (panel) panel.hidden = !selected;
  });
  moveIndicator(tab);
  if (focus) tab.focus();
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => activateTab(tab));
  tab.addEventListener("keydown", (event) => {
    let next = null;
    if (event.key === "ArrowRight") next = tabs[(index + 1) % tabs.length];
    else if (event.key === "ArrowLeft") next = tabs[(index - 1 + tabs.length) % tabs.length];
    else if (event.key === "Home") next = tabs[0];
    else if (event.key === "End") next = tabs[tabs.length - 1];
    if (next) {
      event.preventDefault();
      activateTab(next, true);
    }
  });
});

const initialTab = tabs.find((tab) => tab.getAttribute("aria-selected") === "true") || tabs[0];
if (initialTab) moveIndicator(initialTab);

/* ============================================================
   Share a link
   ============================================================ */

const urlForm = $("urlForm");
const urlInput = $("urlInput");
const shortenBtn = $("shortenBtn");
const shortenError = $("shortenError");
const formView = $("shortenFormWrap");
const resultView = $("shortenResultWrap");
const codeText = $("codeText");
const copyHint = $("copyHint");
const timerFill = $("timerFill");
const timerTrack = $("timerTrack");
const expiryText = $("expiryText");
const resetBtn = $("resetBtn");

let countdown = null;
let expiresAt = 0;
let currentCode = "";

function renderCode(code) {
  codeText.textContent = "";
  Array.from(code).forEach((character) => {
    const cell = document.createElement("span");
    cell.className = "code-char";
    cell.textContent = character;
    codeText.appendChild(cell);
  });
}

function revealCode(code) {
  const cells = codeText.querySelectorAll(".code-char");
  if (!canAnimate) return;
  cells.forEach((cell) => {
    cell.style.opacity = "0";
  });
  animate(
    cells,
    { opacity: [0, 1], y: [9, 0], rotateX: [-85, 0] },
    {
      delay: typeof motion.stagger === "function" ? motion.stagger(0.045) : 0,
      duration: 0.5,
      ease: [0.22, 0.61, 0.36, 1],
    }
  ).then(() => {
    cells.forEach((cell) => {
      cell.style.opacity = "";
    });
  });
}

function updateCountdown(remaining, total) {
  const percent = Math.max(0, Math.min(100, (remaining / total) * 100));
  timerFill.style.width = `${percent}%`;
  timerFill.classList.toggle("warning", percent <= 50 && percent > 25);
  timerFill.classList.toggle("danger", percent <= 25);
  timerTrack.setAttribute("aria-valuenow", String(Math.round(percent)));
  expiryText.textContent = formatClock(remaining);
  expiryText.classList.toggle("danger", percent <= 25);
}

function expireCode() {
  codeText.classList.add("expired");
  copyHint.textContent = "Code expired";
  copyHint.className = "copy-hint error";
  announce("This code has expired. Create a new one.");
  animate(codeText, { opacity: [1, 0.5] }, { duration: 0.4 });
}

function startCountdown(totalSeconds) {
  if (countdown) clearInterval(countdown);
  const total = Math.max(1, Number(totalSeconds) || 600);
  expiresAt = Date.now() + total * 1000;
  updateCountdown(total, total);

  countdown = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
    updateCountdown(remaining, total);
    if (remaining <= 0) {
      clearInterval(countdown);
      countdown = null;
      expireCode();
    }
  }, 300);
}

async function showResult(data) {
  currentCode = data.code;
  codeText.dataset.original = data.code;
  codeText.classList.remove("expired");
  codeText.setAttribute("aria-label", `Copy code ${data.code}`);
  renderCode(data.code);
  copyHint.textContent = "Click the code to copy";
  copyHint.className = "copy-hint";
  startCountdown(data.expiresInSeconds);

  await animate(formView, { opacity: [1, 0], y: [0, -10] }, { duration: 0.18, ease: "easeIn" });
  formView.hidden = true;
  resultView.hidden = false;
  animate(resultView, { opacity: [0, 1], y: [10, 0] }, { duration: 0.35, ease: [0.22, 0.61, 0.36, 1] });
  revealCode(data.code);

  codeText.focus({ preventScroll: true });
  announce(`Code ${data.code} created. It expires in 10 minutes or after one use.`);
}

urlForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearError(shortenError);

  let url = urlInput.value.trim();
  if (!url) {
    showError(shortenError, "Paste a link first.", urlInput);
    return;
  }
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("protocol");
  } catch {
    showError(shortenError, "That doesn't look like a valid http(s) link.", urlInput);
    return;
  }

  setLoading(shortenBtn, true, "Creating code");
  try {
    const response = await fetch("/api/shorten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
    if (!data.code) throw new Error("The server did not return a code.");
    await showResult(data);
  } catch (error) {
    showError(shortenError, error.message || "Could not create a code.", urlInput);
  } finally {
    setLoading(shortenBtn, false);
  }
});

resetBtn.addEventListener("click", async () => {
  if (countdown) {
    clearInterval(countdown);
    countdown = null;
  }
  currentCode = "";
  codeText.dataset.original = "";
  codeText.textContent = "";
  codeText.classList.remove("expired");
  copyHint.textContent = "Click the code to copy";
  copyHint.className = "copy-hint";
  timerFill.style.width = "100%";
  timerFill.classList.remove("warning", "danger");
  expiryText.textContent = "10:00";
  expiryText.classList.remove("danger");

  await animate(resultView, { opacity: [1, 0], y: [0, 8] }, { duration: 0.16, ease: "easeIn" });
  resultView.hidden = true;
  formView.hidden = false;
  animate(formView, { opacity: [0, 1], y: [-8, 0] }, { duration: 0.28, ease: [0.22, 0.61, 0.36, 1] });

  urlInput.value = "";
  clearError(shortenError);
  urlInput.focus();
});

/* ---------- copy to clipboard ---------- */

function legacyCopy(text) {
  const area = document.createElement("textarea");
  area.value = text;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  if (!ok) throw new Error("copy failed");
}

function showCopied() {
  copyHint.textContent = "Copied to clipboard";
  copyHint.className = "copy-hint success";
  announce("Code copied.");

  const stamp = $("copyStamp");
  if (stamp) {
    if (canAnimate) {
      motion.animate(
        stamp,
        { opacity: [0, 1], scale: [0.7, 1], rotate: [-16, -6, -8] },
        { duration: 0.45, ease: [0.22, 0.61, 0.36, 1] }
      );
      setTimeout(() => {
        motion.animate(stamp, { opacity: 0, scale: 1.06 }, { duration: 0.3 });
      }, 1400);
    } else {
      stamp.classList.add("is-visible");
      setTimeout(() => stamp.classList.remove("is-visible"), 1400);
    }
  }

  setTimeout(() => {
    if (!codeText.classList.contains("expired")) {
      copyHint.textContent = "Click the code to copy";
      copyHint.className = "copy-hint";
    }
  }, 1900);
}

async function copyCode() {
  if (!currentCode || codeText.classList.contains("expired")) return;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(currentCode);
      } catch {
        legacyCopy(currentCode);
      }
    } else {
      legacyCopy(currentCode);
    }
    showCopied();
  } catch {
    copyHint.textContent = "Copy failed — select and copy manually";
    copyHint.className = "copy-hint error";
    announce("Could not copy the code.");
  }
}

codeText.addEventListener("click", copyCode);

/* ============================================================
   Use a code
   ============================================================ */

const codeForm = $("codeForm");
const goBtn = $("goBtn");
const redirectError = $("redirectError");
const otpGroup = $("otpGroup");
const otpInputs = Array.from(document.querySelectorAll(".otp-input"));

let resolving = false;

function otpValue() {
  return otpInputs.map((input) => input.value).join("");
}

function focusOtp(index) {
  const target = otpInputs[Math.max(0, Math.min(otpInputs.length - 1, index))];
  if (target) {
    target.focus();
    target.select();
  }
}

function fillOtp(raw) {
  const clean = String(raw || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
  otpInputs.forEach((input, index) => {
    input.value = clean[index] || "";
  });
  focusOtp(Math.min(clean.length, otpInputs.length - 1));
  if (clean.length === 6) maybeSubmit();
}

function maybeSubmit() {
  if (!resolving && otpValue().length === 6) submitCode();
}

otpInputs.forEach((input, index) => {
  input.addEventListener("input", () => {
    clearError(redirectError);
    const clean = input.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    input.value = clean.slice(-1);
    if (input.value && index < otpInputs.length - 1) focusOtp(index + 1);
    if (otpValue().length === 6) maybeSubmit();
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Backspace" && !input.value && index > 0) {
      event.preventDefault();
      otpInputs[index - 1].value = "";
      focusOtp(index - 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusOtp(index - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      focusOtp(index + 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      submitCode();
    }
  });

  input.addEventListener("paste", (event) => {
    event.preventDefault();
    const data = event.clipboardData || window.clipboardData;
    fillOtp(data ? data.getData("text") : "");
  });
});

codeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  submitCode();
});

async function submitCode() {
  if (resolving) return;
  clearError(redirectError);

  const code = otpValue();
  if (code.length !== 6) {
    const empty = otpInputs.find((input) => !input.value) || otpInputs[0];
    showError(redirectError, "Enter all 6 characters.", empty);
    return;
  }

  resolving = true;
  setLoading(goBtn, true, "Locating");
  try {
    const response = await fetch(`/api/resolve?code=${encodeURIComponent(code)}`);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
    if (!data.url) throw new Error("That code did not return a link.");

    setLoading(goBtn, true, "Opening");
    announce("Code accepted. Redirecting.");
    window.location.href = data.url;
  } catch (error) {
    showError(redirectError, error.message || "Invalid or expired code.", otpGroup);
    setLoading(goBtn, false);
    resolving = false;
  }
}
