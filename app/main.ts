// Local editor, "Edit as JSON" mode: type or load resume JSON, see problems at once, preview the page.
// Uses the same pure core as the CLI (parseResume, estimateHeight, renderResume). No server, no upload.

import example from "../data/resume.example.json?raw";
import f400 from "@fontsource/inter/files/inter-latin-400-normal.woff2?url";
import f500 from "@fontsource/inter/files/inter-latin-500-normal.woff2?url";
import f600 from "@fontsource/inter/files/inter-latin-600-normal.woff2?url";
import f700 from "@fontsource/inter/files/inter-latin-700-normal.woff2?url";
import { renderResume } from "../src/render";
import { estimateHeight, parseResume } from "../src/schema";
import { locate, parsePath, syntaxErrorOffset } from "./locate";

const STORAGE_KEY = "open-resume-kit:json";
/** Wait this long after the last keystroke before reloading the preview. Checks and the meter stay instant. */
const PREVIEW_DELAY_MS = 150;
const PAGE_WIDTH_WITH_MARGINS = 842;
const PAGE_HEIGHT_WITH_MARGINS = 1171;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const editor = $<HTMLTextAreaElement>("json");
const gutter = $("gutter");
const status = $("status");
const problems = $("problems");
const problemsTitle = $("problems-title");
const errors = $("errors");
const preview = $<HTMLIFrameElement>("preview");
const blocked = $("blocked");
const meterBar = $("meter-bar");
const meterLabel = $("meter-label");
const printButton = $<HTMLButtonElement>("print");
const fileInput = $<HTMLInputElement>("file");

// The browser loads the font files from the dev server instead of embedding them as base64.
const fontCss = [
  [400, f400],
  [500, f500],
  [600, f600],
  [700, f700],
]
  .map(
    ([weight, url]) =>
      `@font-face{font-family:"Inter";font-weight:${weight};font-style:normal;font-display:block;src:url(${new URL(String(url), location.href).href}) format("woff2")}`,
  )
  .join("\n");

// ---------------------------------------------------------------------------
// Line numbers
// ---------------------------------------------------------------------------

let badLine: number | null = null;

function drawGutter() {
  const lines = editor.value.split("\n").length;
  gutter.replaceChildren(
    ...Array.from({ length: lines }, (_, i) => {
      const row = document.createElement("div");
      row.textContent = String(i + 1);
      if (i + 1 === badLine) row.className = "bad";
      return row;
    }),
  );
  gutter.scrollTop = editor.scrollTop;
}

function lineOf(offset: number): number {
  return editor.value.slice(0, offset).split("\n").length;
}

editor.addEventListener("scroll", () => (gutter.scrollTop = editor.scrollTop));

// ---------------------------------------------------------------------------
// Page-fill meter and problem list
// ---------------------------------------------------------------------------

function setMeter(total: number | null, limit: number) {
  if (total === null) {
    meterLabel.textContent = "";
    meterBar.style.width = "0";
    return;
  }
  const fill = total / limit;
  const detail = document.createElement("span");
  detail.className = "detail";
  detail.textContent = ` (${Math.round(total)} of ${limit} px)`;
  meterLabel.replaceChildren(`${Math.round(fill * 100)}% of the page`, detail);
  meterBar.style.width = `${Math.min(fill, 1) * 100}%`;
  meterBar.className = fill > 1 ? "over" : fill > 0.95 ? "warn" : "";
}

/** Move the cursor to a place in the text and bring that line into view. */
function jumpTo(start: number, end: number) {
  editor.focus();
  editor.setSelectionRange(start, end);
  // The line height is 20 px on a desktop and 24 px on a phone (see style.css).
  const top = (lineOf(start) - 1) * parseFloat(getComputedStyle(editor).lineHeight);
  editor.scrollTop = Math.max(0, top - editor.clientHeight / 3);
}

function showProblems(list: string[]) {
  $("view-edit").dataset.count = String(list.length);
  problems.hidden = list.length === 0;
  problemsTitle.textContent = `${list.length} problem${list.length === 1 ? "" : "s"} (click one to jump to it)`;
  errors.replaceChildren(
    ...list.map((message) => {
      const split = message.indexOf(": ");
      const label = split > 0 ? message.slice(0, split) : "";
      const text = split > 0 ? message.slice(split + 2) : message;
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "error-item";
      const code = document.createElement("code");
      code.textContent = label || "(resume)";
      const go = document.createElement("span");
      go.className = "go";
      go.textContent = "go to";
      button.append(code, text, go);
      button.addEventListener("click", () => {
        if (label === "(json)") {
          const offset = syntaxErrorOffset(text);
          if (offset !== null) jumpTo(offset, Math.min(offset + 1, editor.value.length));
          return;
        }
        const range = locate(editor.value, parsePath(label));
        // A missing field points at the object that should hold it: select only its first character.
        const container = /[{[]/.test(editor.value[range.start] ?? "");
        jumpTo(range.start, container ? range.start + 1 : range.end);
      });
      item.append(button);
      return item;
    }),
  );
}

// ---------------------------------------------------------------------------
// Checking and previewing
// ---------------------------------------------------------------------------

let shownHtml = "";
let pendingHtml = "";
let previewTimer: number | undefined;

/** Reload the preview only if the page really changed. */
function showPreview(html: string) {
  if (html === shownHtml) return;
  shownHtml = html;
  preview.srcdoc = html;
}

function schedulePreview(html: string) {
  pendingHtml = html;
  window.clearTimeout(previewTimer);
  if (html === shownHtml) return;
  previewTimer = window.setTimeout(() => showPreview(pendingHtml), PREVIEW_DELAY_MS);
}

function update() {
  drawGutter();
  localStorage.setItem(STORAGE_KEY, editor.value);
  badLine = null;
  let raw: unknown;
  try {
    raw = JSON.parse(editor.value);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const offset = syntaxErrorOffset(message);
    if (offset !== null) badLine = lineOf(offset);
    fail([`(json): ${message}`]);
    return;
  }
  const result = parseResume(raw);
  if (!result.ok) {
    fail(result.errors);
    return;
  }
  const estimate = estimateHeight(result.data);
  status.textContent = "Valid · fits one page";
  status.className = "chip ok";
  showProblems([]);
  setMeter(estimate.total, estimate.limit);
  blocked.hidden = true;
  printButton.disabled = false;
  schedulePreview(renderResume(result.data, { fontCss }));
  drawGutter();
}

/** Invalid data is never previewed as if it were fine: the last good page is covered. */
function fail(list: string[]) {
  window.clearTimeout(previewTimer);
  status.textContent = `${list.length} problem${list.length === 1 ? "" : "s"}`;
  status.className = "chip bad";
  showProblems(list);
  setMeter(null, 0);
  blocked.hidden = false;
  printButton.disabled = true;
  drawGutter();
}

// ---------------------------------------------------------------------------
// Preview size: scale the 794 px page down to fit the pane
// ---------------------------------------------------------------------------

const sheet = $("sheet");
let actualSize = false;
function fitPreview() {
  const fit = Math.min(1, sheet.parentElement!.clientWidth / PAGE_WIDTH_WITH_MARGINS);
  const scale = actualSize ? 1 : fit;
  sheet.style.transform = `scale(${scale})`;
  sheet.style.width = `${PAGE_WIDTH_WITH_MARGINS * scale}px`;
  sheet.style.height = `${PAGE_HEIGHT_WITH_MARGINS * scale}px`;
}
new ResizeObserver(fitPreview).observe($("desk"));

const zoomButton = $<HTMLButtonElement>("zoom");
zoomButton.addEventListener("click", () => {
  actualSize = !actualSize;
  zoomButton.textContent = actualSize ? "Fit" : "100%";
  fitPreview();
});

// On a narrow screen only one pane shows at a time.
function showView(view: "edit" | "preview") {
  document.body.dataset.view = view;
  for (const name of ["edit", "preview"] as const) {
    const tab = $(`view-${name}`);
    tab.classList.toggle("active", name === view);
    tab.setAttribute("aria-selected", String(name === view));
  }
}
$("view-edit").addEventListener("click", () => showView("edit"));
$("view-preview").addEventListener("click", () => showView("preview"));
showView("edit");

// ---------------------------------------------------------------------------
// Buttons and files
// ---------------------------------------------------------------------------

function setText(text: string) {
  editor.value = text;
  editor.scrollTop = 0;
  update();
}

editor.addEventListener("input", update);
$("example").addEventListener("click", () => setText(example));
$("load").addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", async () => {
  const file = fileInput.files?.[0];
  if (file) setText(await file.text());
  fileInput.value = "";
});
$("format").addEventListener("click", () => {
  try {
    setText(JSON.stringify(JSON.parse(editor.value), null, 2) + "\n");
  } catch {
    // Not valid JSON yet: the problem list already says where.
  }
});
$("download-json").addEventListener("click", () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([editor.value], { type: "application/json" }));
  link.download = "resume.json";
  link.click();
  URL.revokeObjectURL(link.href);
});
printButton.addEventListener("click", () => {
  // If a change is still waiting for the delay, show it first and print once it has loaded.
  if (pendingHtml !== shownHtml) {
    preview.addEventListener("load", () => preview.contentWindow?.print(), { once: true });
    showPreview(pendingHtml);
  } else {
    preview.contentWindow?.print();
  }
});

// Drop a .json file on the editor to open it.
const dropTarget = document.body;
dropTarget.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropTarget.classList.add("drop");
});
dropTarget.addEventListener("dragleave", () => dropTarget.classList.remove("drop"));
dropTarget.addEventListener("drop", async (event) => {
  event.preventDefault();
  dropTarget.classList.remove("drop");
  const file = event.dataTransfer?.files[0];
  if (file) setText(await file.text());
});

editor.value = localStorage.getItem(STORAGE_KEY) ?? example;
update();
showPreview(pendingHtml);
