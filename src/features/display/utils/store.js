import { useSyncExternalStore } from "react";
import { loadDisplay, saveDisplay } from "../api/display";
import { DEFAULTS, clean } from "./options";

// Settings are kept in two places. The browser makes them load instantly, and the
// profile makes them follow a student to any computer.
const KEY = "sandbox-display";
const THEME_KEY = "sandbox-theme"; // index.html reads this, so the page never flashes the wrong color
const DARK = window.matchMedia("(prefers-color-scheme: dark)");

let settings = DEFAULTS;
let unsavedFor = null; // whose profile still needs these settings
let userId = null;
let timer;
const listeners = new Set();

try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  settings = clean(saved?.settings);
  unsavedFor = saved?.unsavedFor ?? null;
} catch {
  // Nothing usable is saved, so start with the defaults.
}

function remember() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ settings, unsavedFor }));
    if (settings.mode === "auto") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, current.theme);
  } catch {
    // This browser is blocking storage, so the settings last until the page closes.
  }
}

// Puts the settings on the page. The colors and fonts themselves are in index.css.
function show() {
  const dark =
    settings.mode === "auto" ? DARK.matches : settings.mode === "dark";
  const theme = `${settings.color === "bw" ? "contrast" : "neutral"}-${
    dark ? "dark" : "light"
  }`;
  const page = document.documentElement;
  page.dataset.theme = theme;
  page.dataset.font = settings.font;
  page.style.fontSize = `${settings.size}%`;
  return { ...settings, dark, theme };
}

let current = show();

function update(newSettings) {
  settings = newSettings;
  current = show();
  remember();
  listeners.forEach((listener) => listener());
}

DARK.addEventListener("change", () => update(settings));

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useDisplay = () => useSyncExternalStore(subscribe, () => current);

// ---------- The profile ----------

async function saveNow() {
  clearTimeout(timer);
  if (!userId || unsavedFor !== userId) return;
  const sending = settings;
  try {
    await saveDisplay(userId, sending);
    if (settings === sending) unsavedFor = null;
    remember();
  } catch {
    // Still in this browser. It tries again after the next change or page load.
  }
}

export function changeDisplay(changes) {
  unsavedFor = userId;
  update({ ...settings, ...changes });
  clearTimeout(timer);
  timer = setTimeout(saveNow, 800);
}

// Runs when we know who is signed in. Their profile wins, unless this browser has something newer.
export async function syncDisplay(id) {
  userId = id;
  if (unsavedFor === id) return saveNow();
  try {
    const saved = await loadDisplay(id);
    if (unsavedFor === id) return; // changed while we were asking
    if (saved) return update(clean(saved));
    if (JSON.stringify(settings) === JSON.stringify(DEFAULTS)) return;
    unsavedFor = id; // picked before they had an account
    await saveNow();
  } catch {
    // Keep using this browser's settings.
  }
}

// Runs before signing out, so the next person on this computer starts fresh.
export async function forgetDisplay() {
  await saveNow();
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(THEME_KEY);
  } catch {
    // Nothing was saved.
  }
}
