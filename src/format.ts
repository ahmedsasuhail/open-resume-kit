// Display helpers shared by the page-height estimate (schema.ts) and the HTML renderer (render.ts).
// Pure module: no node: imports.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const EN_DASH = "–";
const MIDDLE_DOT = "·";

/** "2022-03" becomes "Mar 2022". */
export function formatMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split("-");
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

/** "Mar 2022 – Present". */
export function roleDates(role: { start: string; end: string }): string {
  const end = role.end === "Present" ? "Present" : formatMonth(role.end);
  return `${formatMonth(role.start)} ${EN_DASH} ${end}`;
}

/** "2013 – 2017". */
export function educationYears(education: { start: number; end: number }): string {
  return `${education.start} ${EN_DASH} ${education.end}`;
}

/** "https://www.linkedin.com/in/name/" becomes "linkedin.com/in/name". */
export function displayUrl(url: string): string {
  return url.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "");
}

/** The role header text after the job title: "· Company, Location". */
export function companyLine(role: { company: string; location: string }): string {
  return `${MIDDLE_DOT} ${role.company}, ${role.location}`;
}

/** Items of the contact line, in display order. */
export function contactItems(basics: {
  location: string;
  email: string;
  phone: string;
  linkedin?: string | undefined;
  github?: string | undefined;
}): string[] {
  const items = [basics.location, basics.email, basics.phone];
  if (basics.linkedin) items.push(displayUrl(basics.linkedin));
  if (basics.github) items.push(displayUrl(basics.github));
  return items;
}

/** "· Description" shown after a certification name. */
export function certificationNote(description: string): string {
  return `${MIDDLE_DOT} ${description}`;
}

/** "School · 2013 – 2017". */
export function schoolLine(education: { school: string; start: number; end: number }): string {
  return `${education.school} ${MIDDLE_DOT} ${educationYears(education)}`;
}
