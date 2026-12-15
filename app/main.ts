// The local editor: fill in a form or edit the JSON, see problems at once, preview the page.
// Uses the same pure core as the CLI (parseResume, estimateHeight, renderResume). No server, no upload.

import example from "../data/resume.example.json?raw";
import f400 from "@fontsource/inter/files/inter-latin-400-normal.woff2?url";
import f500 from "@fontsource/inter/files/inter-latin-500-normal.woff2?url";
import f600 from "@fontsource/inter/files/inter-latin-600-normal.woff2?url";
import f700 from "@fontsource/inter/files/inter-latin-700-normal.woff2?url";
import { renderResume } from "../src/render";
import { estimateHeight, parseResume } from "../src/schema";
import { confirmDialog, setupWelcome } from "./dialogs";
import { createFields } from "./fields";
import { highlightJson } from "./highlight";
import { locate, parsePath, syntaxErrorOffset } from "./locate";
import { setupMenus } from "./menu";
import { describePageProblem, describeProblem, describeSyntaxProblem } from "./messages";
import { getAt } from "./paths";

const STORAGE_KEY = "open-resume-kit:json";
/** The last text that passed every check. "Restore last working version" brings it back. */
const LAST_GOOD_KEY = "open-resume-kit:last-good";
/** Wait this long after the last keystroke before reloading the preview. Checks and the meter stay instant. */
const PREVIEW_DELAY_MS = 150;
const PAGE_WIDTH_WITH_MARGINS = 842;
const PAGE_HEIGHT_WITH_MARGINS = 1171;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const editor = $<HTMLTextAreaElement>("json");
const gutter = $("gutter");
const highlight = $("highlight");
const status = $("status");
const problems = $("problems");
const problemsTitle = $("problems-title");
const errors = $("errors");
const preview = $<HTMLIFrameElement>("preview");
const blocked = $("blocked");
const meterBar = $("meter-bar");
const meterLabel = $("meter-label");
const savePdf = $<HTMLButtonElement>("save-pdf");
const fileInput = $<HTMLInputElement>("file");

// The browser loads the font files from the server instead of embedding them as base64.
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
// The JSON editor: line numbers and colours
// ---------------------------------------------------------------------------

let badLine: number | null = null;
/** Top of each logical line in the editor, in px. With word wrap a line can take several rows. */
let lineTops: number[] = [];

const WRAP_KEY = "open-resume-kit:wrap";
let wrapOn = localStorage.getItem(WRAP_KEY) !== "off"; // on by default
const editorBox = $("editor");
const mirror = $("mirror");
const wrapButton = $<HTMLButtonElement>("wrap");

function drawGutter() {
  const lines = editor.value.split("\n");
  const lineHeight = parseFloat(getComputedStyle(editor).lineHeight);
  let heights: number[];
  if (wrapOn) {
    // Lay the same text out in a hidden copy with the same width and font, and read each line's height.
    mirror.style.width = `${editor.clientWidth}px`;
    mirror.replaceChildren(
      ...lines.map((line) => {
        const row = document.createElement("div");
        row.textContent = line === "" ? " " : line;
        return row;
      }),
    );
    heights = [...mirror.children].map((row) => (row as HTMLElement).offsetHeight);
  } else {
    heights = lines.map(() => lineHeight);
  }
  let top = 0;
  lineTops = heights.map((h) => {
    const start = top;
    top += h;
    return start;
  });
  gutter.replaceChildren(
    ...lines.map((_, i) => {
      const row = document.createElement("div");
      row.textContent = String(i + 1);
      row.style.height = `${heights[i]}px`;
      if (i + 1 === badLine) row.className = "bad";
      return row;
    }),
  );
  syncScroll();
}

/**
 * The colours live in a <pre> behind the textarea. It must be exactly as wide as the text area inside the
 * scrollbar, and scrolled to the same place, for the coloured text to sit right under the typed text.
 */
function drawHighlight() {
  highlight.style.width = `${editor.clientWidth}px`;
  highlight.innerHTML = highlightJson(editor.value);
  syncScroll();
}

function syncScroll() {
  gutter.scrollTop = editor.scrollTop;
  highlight.scrollTop = editor.scrollTop;
  highlight.scrollLeft = editor.scrollLeft;
}

function setWrap(on: boolean) {
  wrapOn = on;
  localStorage.setItem(WRAP_KEY, on ? "on" : "off");
  editor.wrap = on ? "soft" : "off";
  editorBox.classList.toggle("wrap", on);
  wrapButton.setAttribute("aria-pressed", String(on));
  wrapButton.querySelector(".state")!.textContent = on ? "On" : "Off";
  drawGutter();
  drawHighlight();
}
wrapButton.addEventListener("click", () => setWrap(!wrapOn));
// A different width changes where lines wrap, so the line numbers must be measured again.
// Measuring inside the observer callback would resize things again straight away, so wait for the next frame.
let redrawFrame = 0;
new ResizeObserver(() => {
  if (mode !== "json") return;
  cancelAnimationFrame(redrawFrame);
  redrawFrame = requestAnimationFrame(() => {
    drawGutter();
    drawHighlight();
  });
}).observe(editor);

function lineOf(offset: number): number {
  return editor.value.slice(0, offset).split("\n").length;
}

editor.addEventListener("scroll", syncScroll);

// ---------------------------------------------------------------------------
// Page-fill meter and problem list
// ---------------------------------------------------------------------------

const meters = [
  { label: meterLabel, bar: meterBar },
  { label: $("meter-label-2"), bar: $("meter-bar-2") },
];

function setMeter(total: number | null, limit: number) {
  if (total === null) {
    for (const { label, bar } of meters) {
      label.textContent = "";
      bar.style.width = "0";
    }
    return;
  }
  const fill = total / limit;
  for (const { label, bar } of meters) {
    const detail = document.createElement("span");
    detail.className = "detail";
    detail.textContent = ` (${Math.round(total)} of ${limit} px)`;
    label.replaceChildren(`${Math.round(fill * 100)}% of the page`, detail);
    bar.style.width = `${Math.min(fill, 1) * 100}%`;
    bar.className = fill > 1 ? "over" : fill > 0.95 ? "warn" : "";
  }
}

/** Move the cursor to a place in the text and bring that line into view. */
function jumpTo(start: number, end: number) {
  editor.focus();
  editor.setSelectionRange(start, end);
  const top = lineTops[lineOf(start) - 1] ?? 0;
  editor.scrollTop = Math.max(0, top - editor.clientHeight / 3);
}

/** What a problem is about: how long the text in that field is, and whether it is empty. */
function contextFor(data: unknown, label: string): { length?: number; empty: boolean } {
  const value = getAt(data, parsePath(label));
  const empty = value === undefined || value === null || value === "";
  return { length: typeof value === "string" ? [...value].length : undefined, empty };
}

function showProblems(list: string[]) {
  $("view-edit").dataset.count = String(list.length);
  $("first-problem").hidden = list.length === 0;
  // In the form, say what is wrong instead of showing an empty page-fill bar.
  document.querySelector<HTMLElement>("#fields-bar .fill")!.hidden = list.length > 0;
  const note = $("fields-note");
  note.hidden = list.length === 0;
  note.textContent = `${list.length} thing${list.length === 1 ? "" : "s"} to fix before the preview can show.`;
  fields.showProblems(list);
  showRestoreButtons(list.length > 0);
  problems.hidden = list.length === 0;
  problemsTitle.textContent = `${list.length} problem${list.length === 1 ? "" : "s"} (click one to jump to it)`;

  let data: unknown;
  try {
    data = JSON.parse(editor.value);
  } catch {
    data = undefined; // a syntax error: the list holds just that one problem
  }
  errors.replaceChildren(
    ...list.map((message) => {
      const split = message.indexOf(": ");
      const label = split > 0 ? message.slice(0, split) : "";
      const text = split > 0 ? message.slice(split + 2) : message;
      const wording =
        label === "(json)"
          ? describeSyntaxProblem(text)
          : (describePageProblem(text) ?? describeProblem(text, contextFor(data, label)));
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "error-item";
      const code = document.createElement("code");
      code.textContent = label === "(json)" ? "syntax" : label || "whole page";
      const go = document.createElement("span");
      go.className = "go";
      go.textContent = "go to";
      button.append(code, wording, go);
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
// Last working version
// ---------------------------------------------------------------------------

let lastGood: string | null = localStorage.getItem(LAST_GOOD_KEY);

/** Offer "Restore last working version" while there are problems and there is something to go back to. */
function showRestoreButtons(hasProblems: boolean) {
  const available = lastGood !== null && lastGood !== editor.value;
  $("restore-form").hidden = !(hasProblems && available);
  $("restore-json").hidden = !(hasProblems && available);
  $<HTMLButtonElement>("tool-restore").disabled = !available;
}

async function restoreLastGood() {
  if (lastGood === null) return;
  const go = await confirmDialog({
    title: "Restore the last working version?",
    body: "Your current text will be replaced by the last resume that passed every check. This cannot be undone.",
    ok: "Restore",
  });
  if (go) setText(lastGood);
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
  if (mode === "json") {
    drawGutter();
    drawHighlight();
  }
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
  // This text passed every check, so it is the one to come back to if a later edit goes wrong.
  if (lastGood !== editor.value) {
    lastGood = editor.value;
    localStorage.setItem(LAST_GOOD_KEY, lastGood);
  }
  const estimate = estimateHeight(result.data);
  status.textContent = "Valid · fits one page";
  status.className = "chip ok";
  showProblems([]);
  setMeter(estimate.total, estimate.limit);
  blocked.hidden = true;
  $("zoombar").hidden = false;
  savePdf.disabled = false;
  schedulePreview(renderResume(result.data, { fontCss }));
  if (mode === "json") drawGutter();
}

/** Invalid data is never previewed as if it were fine: the last good page is covered. */
function fail(list: string[]) {
  window.clearTimeout(previewTimer);
  status.textContent = `${list.length} problem${list.length === 1 ? "" : "s"}`;
  status.className = "chip bad";
  showProblems(list);
  setMeter(null, 0);
  blocked.hidden = false;
  $("zoombar").hidden = true;
  savePdf.disabled = true;
  if (mode === "json") drawGutter();
}

// ---------------------------------------------------------------------------
// Preview size: scale the 794 px page down to fit the pane
// ---------------------------------------------------------------------------

const sheet = $("sheet");
const desk = $("desk");
const zoomLabel = $("zoom-label");
const zoomIn = $<HTMLButtonElement>("zoom-in");
const zoomOut = $<HTMLButtonElement>("zoom-out");
const zoomFit = $<HTMLButtonElement>("zoom-fit");

const ZOOM_STEPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];
/** "fit" scales the page to the pane width (never above 100%). A number is a fixed zoom. */
let zoom: number | "fit" = "fit";

function currentScale(): number {
  return zoom === "fit" ? Math.min(1, desk.clientWidth / PAGE_WIDTH_WITH_MARGINS) : zoom;
}

function fitPreview() {
  const scale = currentScale();
  sheet.style.transform = `scale(${scale})`;
  sheet.style.width = `${PAGE_WIDTH_WITH_MARGINS * scale}px`;
  sheet.style.height = `${PAGE_HEIGHT_WITH_MARGINS * scale}px`;
  zoomLabel.textContent = `${Math.round(scale * 100)}%`;
  zoomFit.setAttribute("aria-pressed", String(zoom === "fit"));
  zoomOut.disabled = scale <= ZOOM_STEPS[0]! + 0.001;
  zoomIn.disabled = scale >= ZOOM_STEPS[ZOOM_STEPS.length - 1]! - 0.001;
  // A grab cursor tells you the page can be dragged (it is larger than the pane).
  desk.classList.toggle(
    "can-pan",
    desk.scrollWidth > desk.clientWidth + 1 || desk.scrollHeight > desk.clientHeight + 1,
  );
}
let fitFrame = 0;
new ResizeObserver(() => {
  cancelAnimationFrame(fitFrame);
  fitFrame = requestAnimationFrame(fitPreview);
}).observe(desk);

/** Change the zoom and keep the middle of what you are looking at in the middle. */
function setZoom(next: number | "fit") {
  const oldWidth = sheet.offsetWidth || 1;
  const oldHeight = sheet.offsetHeight || 1;
  const centreX = (desk.scrollLeft + desk.clientWidth / 2) / oldWidth;
  const centreY = (desk.scrollTop + desk.clientHeight / 2) / oldHeight;
  zoom = next;
  fitPreview();
  desk.scrollLeft = centreX * sheet.offsetWidth - desk.clientWidth / 2;
  desk.scrollTop = centreY * sheet.offsetHeight - desk.clientHeight / 2;
}

function stepZoom(direction: 1 | -1) {
  const scale = currentScale();
  const next =
    direction > 0
      ? ZOOM_STEPS.find((step) => step > scale + 0.01)
      : [...ZOOM_STEPS].reverse().find((step) => step < scale - 0.01);
  if (next !== undefined) setZoom(next);
}
zoomIn.addEventListener("click", () => stepZoom(1));
zoomOut.addEventListener("click", () => stepZoom(-1));
zoomFit.addEventListener("click", () => setZoom("fit"));
// Hold the left mouse button and drag to move around the page, like a hand tool.
// Touch screens already scroll by dragging, so this is for a mouse or a pen.
let pan: { x: number; y: number; left: number; top: number } | null = null;
desk.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || event.pointerType === "touch" || !desk.classList.contains("can-pan")) return;
  pan = { x: event.clientX, y: event.clientY, left: desk.scrollLeft, top: desk.scrollTop };
  desk.setPointerCapture(event.pointerId);
  desk.classList.add("panning");
});
desk.addEventListener("pointermove", (event) => {
  if (!pan) return;
  desk.scrollLeft = pan.left - (event.clientX - pan.x);
  desk.scrollTop = pan.top - (event.clientY - pan.y);
});
function endPan() {
  pan = null;
  desk.classList.remove("panning");
}
desk.addEventListener("pointerup", endPan);
desk.addEventListener("pointercancel", endPan);

// Ctrl or Cmd + scroll zooms the preview. A trackpad pinch on a laptop arrives as the same event.
desk.addEventListener(
  "wheel",
  (event) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    stepZoom(event.deltaY < 0 ? 1 : -1);
  },
  { passive: false },
);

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
// Form and JSON views
// ---------------------------------------------------------------------------

type Mode = "form" | "json";
const MODE_KEY = "open-resume-kit:mode";
const editorPane = document.querySelector<HTMLElement>(".editor-pane")!;
const notice = $("notice");
let mode: Mode = localStorage.getItem(MODE_KEY) === "json" ? "json" : "form"; // the form is the main view

// The form writes into the data. The JSON text is rewritten from it, so both views always agree.
const fields = createFields($("fields"), (model) => {
  editor.value = JSON.stringify(model, null, 2) + "\n";
  update();
});

/** Switch view. The form needs valid JSON; if the text is not, stay in the JSON view and say why. */
function setMode(next: Mode): boolean {
  if (next === "form") {
    let data: unknown;
    try {
      data = JSON.parse(editor.value);
    } catch {
      notice.textContent = "The form needs valid JSON. Fix the typo in the JSON view first.";
      notice.hidden = false;
      return false;
    }
    if (data === null || typeof data !== "object" || Array.isArray(data)) {
      notice.textContent = "The form needs a JSON object at the top level.";
      notice.hidden = false;
      return false;
    }
    fields.render(data as Record<string, unknown>);
  }
  mode = next;
  localStorage.setItem(MODE_KEY, next);
  notice.hidden = true;
  editorPane.dataset.mode = next;
  $<HTMLButtonElement>("tool-format").disabled = next !== "json";
  for (const name of ["form", "json"] as const) {
    const tab = $(`mode-${name}`);
    tab.classList.toggle("active", name === next);
    tab.setAttribute("aria-selected", String(name === next));
  }
  update();
  return true;
}
$("mode-form").addEventListener("click", () => setMode("form"));
$("mode-json").addEventListener("click", () => setMode("json"));
$("first-problem").addEventListener("click", () => fields.focusFirstProblem());

// ---------------------------------------------------------------------------
// Buttons, menus and files
// ---------------------------------------------------------------------------

function setText(text: string) {
  editor.value = text;
  editor.scrollTop = 0;
  update();
  // Show the new data in the form too. If it is not valid JSON, open the JSON view so it can be fixed.
  if (mode === "form" && !setMode("form")) setMode("json");
}

setupMenus();
const welcome = setupWelcome();
$("help").addEventListener("click", welcome.open);

editor.addEventListener("input", update);
$("load").addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", async () => {
  const file = fileInput.files?.[0];
  if (file) setText(await file.text());
  fileInput.value = "";
});

$("tool-example").addEventListener("click", async () => {
  if (editor.value !== example) {
    const go = await confirmDialog({
      title: "Load the example data?",
      body: "Your current text will be replaced by a fictional resume. Save it first (Save, then Download as JSON) if you want to keep it.",
      ok: "Load example",
    });
    if (!go) return;
  }
  setText(example);
});
$("tool-format").addEventListener("click", () => {
  try {
    setText(JSON.stringify(JSON.parse(editor.value), null, 2) + "\n");
  } catch {
    // Not valid JSON yet: the problem list already says where.
  }
});
$("tool-restore").addEventListener("click", restoreLastGood);
$("restore-form").addEventListener("click", restoreLastGood);
$("restore-json").addEventListener("click", restoreLastGood);

$("save-json").addEventListener("click", () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([editor.value], { type: "application/json" }));
  link.download = "resume.json";
  link.click();
  URL.revokeObjectURL(link.href);
});
savePdf.addEventListener("click", () => {
  // If a change is still waiting for the delay, show it first and print once it has loaded.
  if (pendingHtml !== shownHtml) {
    preview.addEventListener("load", () => preview.contentWindow?.print(), { once: true });
    showPreview(pendingHtml);
  } else {
    preview.contentWindow?.print();
  }
});

// Drop a .json file on the page to open it.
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
setWrap(wrapOn);
update();
if (!setMode(mode)) setMode("json");
showPreview(pendingHtml);
welcome.showFirstTime();
