// Renders a validated resume to one HTML page.
// Pure module: no node: imports. Fonts are passed in as CSS (see fonts.node.ts), so this also runs in a browser.
//
// If you change the CSS or the markup, recheck the layout constants at the top of schema.ts
// and update docs/DESIGN.md. See docs/ARCHITECTURE.md ("How to recalibrate").

import { certificationNote, companyLine, contactItems, educationYears, roleDates } from "./format";
import type { Resume } from "./schema";

export interface RenderOptions {
  /** `@font-face` rules for the Inter font. Use loadFontCss() from fonts.node.ts in Node. */
  fontCss: string;
}

const CSS = `:root{--accent:#1F3A5F}
*{box-sizing:border-box}
body{margin:0;background:#E9ECF1;font-family:Inter,system-ui,sans-serif}
.page{width:794px;height:1123px;margin:24px auto;padding:40px 48px;background:#fff;color:#1B2430;font-size:13px;line-height:1.5;display:flex;flex-direction:column;gap:14px;overflow:hidden;overflow-wrap:anywhere;box-shadow:0 2px 14px rgba(20,30,50,.18)}
.page>*{flex-shrink:0}
header{display:flex;flex-direction:column;gap:3px;padding-bottom:12px;border-bottom:2px solid var(--accent)}
h1{margin:0;font-size:30px;line-height:1.15;font-weight:700;letter-spacing:-.5px}
.title{font-size:14px;font-weight:500;color:var(--accent)}
.contact{display:flex;flex-wrap:wrap;gap:2px 16px;margin-top:5px;font-size:12px;color:#4A5568}
section{display:flex;flex-direction:column;gap:6px}
h2{margin:0;padding-bottom:4px;border-bottom:1px solid #D5DAE1;font-size:12px;line-height:1.4;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:var(--accent)}
p{margin:0}
.role{display:flex;flex-direction:column;gap:3px;margin-top:2px}
.role~.role{margin-top:4px}
.role-head{display:flex;justify-content:space-between;align-items:baseline;gap:16px}
h3{margin:0;font-size:13.5px;line-height:1.4;font-weight:600}
h3 span{font-weight:400;color:#4A5568}
.dates{flex-shrink:0;font-size:12px;color:#5A6472}
ul{margin:0;padding-left:16px}
li{margin-bottom:2px}
li:last-child{margin-bottom:0}
li::marker{color:#6B7684}
.skills{display:flex;flex-direction:column;gap:1px}
.skill{display:flex;gap:12px}
.skill b{flex:0 0 150px;font-weight:600}
.skill span{flex:1;min-width:0}
.bottom{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:32px}
.stack{display:flex;flex-direction:column;gap:2px}
.stack b{font-weight:600}
.stack i{font-style:normal;font-size:12px;color:#5A6472}
.edu span{display:block;color:#4A5568}
.warn{position:fixed;top:0;left:0;right:0;padding:10px 16px;background:#B42318;color:#fff;font:600 14px Inter,system-ui,sans-serif;text-align:center;z-index:10}
.warn[hidden]{display:none}
@page{size:A4;margin:0}
@media print{body{background:#fff}.page{margin:0;box-shadow:none}.warn{display:none}}`;

const OVERFLOW_SCRIPT = `(function () {
  function check() {
    var p = document.getElementById("page");
    document.getElementById("warn").hidden = !(p.scrollHeight > p.clientHeight + 1);
  }
  window.addEventListener("load", check);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(check);
})();`;

const MIDDLE_DOT = "·";

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderResume(resume: Resume, options: RenderOptions): string {
  const { basics } = resume;
  const contact = contactItems(basics)
    .map((item) => `<span>${esc(item)}</span>`)
    .join("");

  const roles = resume.experience
    .map((role) => {
      const bullets = role.bullets.map((b) => `<li>${esc(b)}</li>`).join("");
      return `    <div class="role">
      <div class="role-head">
        <h3>${esc(role.title)} <span>${esc(companyLine(role))}</span></h3>
        <span class="dates">${esc(roleDates(role))}</span>
      </div>
      <ul>${bullets}</ul>
    </div>`;
    })
    .join("\n");

  const skills = resume.skills
    .map((row) => `<div class="skill"><b>${esc(row.label)}</b><span>${esc(row.items.join(", "))}</span></div>`)
    .join("");

  const certs = resume.certifications
    .map((c) => `<div><b>${esc(c.name)}</b> <i>${esc(certificationNote(c.description))}</i></div>`)
    .join("");

  const education = resume.education
    .map(
      (e) =>
        `<div class="edu"><b>${esc(e.degree)}</b><span>${esc(e.school)} ${MIDDLE_DOT} ${esc(educationYears(e))}</span></div>`,
    )
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(basics.name)} - Resume</title>
<style>
${options.fontCss}
${CSS}
</style>
</head>
<body>
<div class="warn" id="warn" hidden>This resume is longer than one page. Shorten the content in your JSON file.</div>
<main class="page" id="page">
  <header>
    <h1>${esc(basics.name)}</h1>
    <div class="title">${esc(basics.title)}</div>
    <div class="contact">${contact}</div>
  </header>
  <section><h2>Summary</h2><p>${esc(resume.summary)}</p></section>
  <section><h2>Experience</h2>
${roles}</section>
  <section><h2>Skills</h2><div class="skills">${skills}</div></section>
  <div class="bottom">
    <section>
      <h2>Certifications</h2>
      <div class="stack">${certs}</div>
    </section>
    <section><h2>Education</h2>${education}</section>
  </div>
</main>
<script>
${OVERFLOW_SCRIPT}
</script>
</body>
</html>
`;
}
