// "Edit fields" mode: a form with one input per field. It edits the same data as the JSON mode.
//
// The form is built again only when the shape changes (add, remove, move, load). While you type, it only
// writes into the data, so the cursor never jumps. Limits come from the schema (limits.ts). Problems
// found by the checks are shown under the field they belong to.

import { isRequired, limitsAt } from "./limits";
import { parsePath } from "./locate";
import { getAt, moveItem, nearestKey, pathKey, removeAt, setAt, type Path } from "./paths";

type Model = Record<string, unknown>;
type Child = Node | string | null | false;

/** Turn the schema checker's wording into something a person filling in a form would say. */
export function friendly(detail: string): string {
  if (/received undefined/.test(detail)) return "is required";
  const typed = /expected (\w+), received (\w+)/.exec(detail);
  if (typed) return `must be a ${typed[1]}`;
  return detail;
}

/** Build an element. `on...` props are event listeners, `true` sets a flag attribute, null and false are skipped. */
function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, unknown> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name === "class") element.className = String(value);
    else if (name.startsWith("on")) element.addEventListener(name.slice(2).toLowerCase(), value as EventListener);
    else if (value === true) element.setAttribute(name, "");
    else if (value !== false && value !== null && value !== undefined) element.setAttribute(name, String(value));
  }
  for (const child of children) if (child) element.append(child);
  return element;
}

const EMPTY: Record<string, unknown> = {
  role: { title: "", company: "", location: "", start: "", end: "", bullets: [""] },
  skill: { label: "", items: [] },
  certification: { name: "", description: "" },
  education: { degree: "", school: "" },
};

interface TextOptions {
  label: string;
  path: Path;
  type?: "text" | "email" | "tel" | "month" | "number";
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  hint?: string;
  autocomplete?: string;
}

export interface Fields {
  /** Build the form from the data. */
  render(model: Model): void;
  /** Show problems under their fields. Messages look like "experience[0].title: must not be empty". */
  showProblems(messages: string[]): void;
  /** Scroll to the first field with a problem and focus it. */
  focusFirstProblem(): void;
}

export function createFields(root: HTMLElement, onChange: (model: Model) => void): Fields {
  let model: Model = {};
  /** Elements that can show a problem, by path key: fields and cards. */
  let registry = new Map<string, HTMLElement>();
  let pendingFocus: string | null = null;

  const changed = () => onChange(model);
  const register = (path: Path, element: HTMLElement) => {
    registry.set(pathKey(path), element);
    element.dataset.path = pathKey(path);
    element.append(h("div", { class: "msgs" }));
    return element;
  };

  // -------------------------------------------------------------------------
  // Inputs
  // -------------------------------------------------------------------------

  function text(options: TextOptions): HTMLElement {
    const { label, path, type = "text", multiline = false } = options;
    const limits = limitsAt(path);
    // Only object keys can be optional. A list item (such as a bullet) is never left out.
    const optional = typeof path[path.length - 1] === "string" && !isRequired(path);
    const current = getAt(model, path);
    const value = current === undefined || current === null ? "" : String(current);
    const id = `f-${pathKey(path).replace(/\./g, "-")}`;

    const attributes = {
      id,
      "data-input": "",
      placeholder: options.placeholder,
      autocomplete: options.autocomplete ?? "off",
      inputmode: type === "number" ? "numeric" : undefined,
    };
    const input = multiline
      ? h("textarea", { ...attributes, rows: options.rows ?? 2 }, value)
      : h("input", {
          ...attributes,
          type,
          value,
          min: type === "number" ? limits.minimum : undefined,
          max: type === "number" ? limits.maximum : undefined,
        });

    const count = limits.maxLength ? h("span", { class: "count" }) : null;
    const showCount = () => {
      if (!count || !limits.maxLength) return;
      const length = [...input.value].length;
      count.textContent = `${length}/${limits.maxLength}`;
      count.classList.toggle("over", length > limits.maxLength);
    };
    showCount();

    input.addEventListener("input", () => {
      const raw = input.value;
      if (type === "number") {
        if (raw === "") removeAt(model, path);
        else setAt(model, path, Number(raw));
      } else if (optional && raw === "") {
        removeAt(model, path); // an empty optional field is left out of the JSON
      } else {
        setAt(model, path, raw);
      }
      showCount();
      changed();
    });

    return register(
      path,
      h(
        "div",
        { class: "field" },
        h("label", { for: id }, label, optional && h("em", {}, " optional")),
        input,
        options.hint ? h("div", { class: "hint" }, options.hint) : null,
        count,
      ),
    );
  }

  /** A card with a title, shown for each item of a list, with move and remove buttons. */
  function card(title: string, path: Path, tools: Child[], ...body: Child[]): HTMLElement {
    return register(
      path,
      h(
        "div",
        { class: "card" },
        h("div", { class: "card-head" }, h("strong", {}, title), h("span", { class: "tools" }, ...tools)),
        ...body,
      ),
    );
  }

  function iconButton(label: string, symbol: string, onClick: () => void, disabled = false): HTMLElement {
    return h("button", { type: "button", class: "icon", "aria-label": label, title: label, disabled, onClick }, symbol);
  }

  /** Up, down and remove buttons for item `index` of the list at `listPath`. */
  function itemTools(listPath: Path, index: number, noun: string, confirmRemove = false): HTMLElement[] {
    const list = getAt(model, listPath) as unknown[];
    return [
      iconButton(`Move ${noun} up`, "↑", () => reshape(() => moveItem(list, index, -1)), index === 0),
      iconButton(`Move ${noun} down`, "↓", () => reshape(() => moveItem(list, index, 1)), index === list.length - 1),
      iconButton(`Remove ${noun}`, "✕", () => {
        if (confirmRemove && !window.confirm(`Remove this ${noun}?`)) return;
        reshape(() => list.splice(index, 1));
      }),
    ];
  }

  function addButton(listPath: Path, noun: string, make: () => unknown, focusField?: string): HTMLElement {
    const list = (getAt(model, listPath) as unknown[] | undefined) ?? [];
    const max = limitsAt(listPath).maxItems;
    const full = max !== undefined && list.length >= max;
    return h(
      "button",
      {
        type: "button",
        class: "add",
        disabled: full,
        title: full ? `At most ${max} ${noun}s` : undefined,
        onClick: () =>
          reshape(() => {
            if (!Array.isArray(getAt(model, listPath))) setAt(model, listPath, []);
            const target = getAt(model, listPath) as unknown[];
            target.push(structuredClone(make()));
            pendingFocus = pathKey([...listPath, target.length - 1, ...(focusField ? [focusField] : [])]);
          }),
      },
      `+ Add ${noun}`,
      max !== undefined ? h("span", { class: "of" }, `${list.length} of ${max}`) : null,
    );
  }

  /** Change the shape of the data (add, remove, move), then build the form again and tell the editor. */
  function reshape(change: () => unknown) {
    change();
    build();
    changed();
  }

  // -------------------------------------------------------------------------
  // Sections
  // -------------------------------------------------------------------------

  const section = (title: string, path: Path, ...body: Child[]) =>
    register(path, h("section", { class: "block" }, h("h3", {}, title), ...body));

  function basics(): HTMLElement {
    const at = (key: string): Path => ["basics", key];
    return section(
      "Basics",
      ["basics"],
      h(
        "div",
        { class: "grid" },
        text({ label: "Full name", path: at("name"), autocomplete: "off" }),
        text({ label: "Job title", path: at("title") }),
        text({ label: "Location", path: at("location"), placeholder: "City, Country" }),
        text({ label: "Email", path: at("email"), type: "email" }),
        text({ label: "Phone", path: at("phone"), type: "tel", placeholder: "+351 910 000 000" }),
        text({ label: "LinkedIn", path: at("linkedin"), placeholder: "https://www.linkedin.com/in/your-name" }),
        text({ label: "GitHub", path: at("github"), placeholder: "https://github.com/your-name" }),
      ),
    );
  }

  function summary(): HTMLElement {
    return section(
      "Summary",
      ["summary"],
      text({
        label: "Two or three lines: who you are, years of experience, main stack, one focus",
        path: ["summary"],
        multiline: true,
        rows: 4,
      }),
    );
  }

  function endField(rolePath: Path): HTMLElement {
    const path = [...rolePath, "end"];
    const id = `f-${pathKey(path).replace(/\./g, "-")}`;
    const present = getAt(model, path) === "Present";
    const month = h("input", {
      id,
      type: "month",
      "data-input": "",
      placeholder: "YYYY-MM",
      value: present ? "" : String(getAt(model, path) ?? ""),
      hidden: present,
    });
    const toggle = h("input", { type: "checkbox", checked: present, "aria-label": "Current role" });
    toggle.addEventListener("change", () => {
      month.hidden = toggle.checked;
      setAt(model, path, toggle.checked ? "Present" : month.value);
      changed();
    });
    month.addEventListener("input", () => {
      setAt(model, path, month.value);
      changed();
    });
    return register(
      path,
      h(
        "div",
        { class: "field" },
        h("label", { for: id }, "End"),
        h("div", { class: "end" }, month, h("label", { class: "check" }, toggle, "Present")),
      ),
    );
  }

  function role(index: number): HTMLElement {
    const base: Path = ["experience", index];
    const at = (key: string): Path => [...base, key];
    const bullets = (getAt(model, at("bullets")) as unknown[] | undefined) ?? [];
    const title = String(getAt(model, at("title")) || "New role");
    return card(
      title,
      base,
      itemTools(["experience"], index, "role", true),
      h(
        "div",
        { class: "grid" },
        text({ label: "Job title", path: at("title") }),
        text({ label: "Company", path: at("company") }),
        text({ label: "Location", path: at("location") }),
        h(
          "div",
          { class: "dates" },
          text({ label: "Start", path: at("start"), type: "month", placeholder: "YYYY-MM" }),
          endField(base),
        ),
      ),
      register(
        at("bullets"),
        h(
          "div",
          { class: "bullets" },
          h("div", { class: "label" }, "Bullets", h("em", {}, " start with a verb, one idea each")),
          ...bullets.map((_, bulletIndex) => bullet(index, bulletIndex)),
          addButton(at("bullets"), "bullet", () => ""),
        ),
      ),
    );
  }

  function bullet(roleIndex: number, index: number): HTMLElement {
    const listPath: Path = ["experience", roleIndex, "bullets"];
    const wrapper = h("div", { class: "bullet" });
    wrapper.append(
      text({ label: `Bullet ${index + 1}`, path: [...listPath, index], multiline: true, rows: 2 }),
      h("div", { class: "tools" }, ...itemTools(listPath, index, "bullet")),
    );
    return wrapper;
  }

  function experience(): HTMLElement {
    const roles = (getAt(model, ["experience"]) as unknown[] | undefined) ?? [];
    return section(
      "Experience",
      ["experience"],
      h("p", { class: "note" }, "Newest role first. Only the newest role can be marked Present."),
      ...roles.map((_, index) => role(index)),
      addButton(["experience"], "role", () => EMPTY.role, "title"),
    );
  }

  function skills(): HTMLElement {
    const rows = (getAt(model, ["skills"]) as { items?: unknown }[] | undefined) ?? [];
    return section(
      "Skills",
      ["skills"],
      h("p", { class: "note" }, "One row per group. Separate the items with commas."),
      ...rows.map((row, index) => {
        const base: Path = ["skills", index];
        const items = Array.isArray(row.items) ? row.items.join(", ") : "";
        const id = `f-skills-${index}-items`;
        const input = h("input", {
          id,
          type: "text",
          "data-input": "",
          value: items,
          placeholder: "TypeScript, React, AWS",
        });
        input.addEventListener("input", () => {
          setAt(
            model,
            [...base, "items"],
            input.value
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean),
          );
          changed();
        });
        return register(
          base,
          h(
            "div",
            { class: "skill" },
            h(
              "div",
              { class: "skill-fields" },
              text({ label: "Group", path: [...base, "label"] }),
              register([...base, "items"], h("div", { class: "field" }, h("label", { for: id }, "Items"), input)),
            ),
            h("div", { class: "tools" }, ...itemTools(["skills"], index, "skill row")),
          ),
        );
      }),
      addButton(["skills"], "skill row", () => EMPTY.skill, "label"),
    );
  }

  function certifications(): HTMLElement {
    const list = (getAt(model, ["certifications"]) as unknown[] | undefined) ?? [];
    return section(
      "Certifications",
      ["certifications"],
      ...list.map((_, index) => {
        const base: Path = ["certifications", index];
        return card(
          String(getAt(model, [...base, "name"]) || "New certification"),
          base,
          itemTools(["certifications"], index, "certification"),
          h(
            "div",
            { class: "grid" },
            text({ label: "Name", path: [...base, "name"] }),
            text({ label: "Short description", path: [...base, "description"] }),
          ),
        );
      }),
      addButton(["certifications"], "certification", () => EMPTY.certification, "name"),
    );
  }

  function education(): HTMLElement {
    const list = (getAt(model, ["education"]) as unknown[] | undefined) ?? [];
    return section(
      "Education",
      ["education"],
      ...list.map((_, index) => {
        const base: Path = ["education", index];
        return card(
          String(getAt(model, [...base, "degree"]) || "New education"),
          base,
          itemTools(["education"], index, "education entry"),
          h(
            "div",
            { class: "grid" },
            text({ label: "Degree", path: [...base, "degree"] }),
            text({ label: "School", path: [...base, "school"] }),
            text({ label: "Start year", path: [...base, "start"], type: "number", placeholder: "2013" }),
            text({ label: "End year", path: [...base, "end"], type: "number", placeholder: "2017" }),
          ),
        );
      }),
      addButton(["education"], "education entry", () => EMPTY.education, "degree"),
    );
  }

  // -------------------------------------------------------------------------
  // Building and problems
  // -------------------------------------------------------------------------

  /** Problems that belong to the whole resume (such as "too tall for one page") show here. */
  const topSlot = h("div", { class: "page-problem" });

  function build() {
    const scroll = root.scrollTop;
    registry = new Map();
    registry.set("", topSlot);
    topSlot.replaceChildren();
    root.replaceChildren(topSlot, basics(), summary(), experience(), skills(), certifications(), education());
    root.scrollTop = scroll;
    if (pendingFocus) {
      root.querySelector<HTMLElement>(`[data-path="${pendingFocus}"] [data-input]`)?.focus();
      pendingFocus = null;
    }
  }

  return {
    render(next) {
      model = next;
      build();
    },

    showProblems(messages) {
      root.querySelectorAll(".msgs").forEach((slot) => slot.replaceChildren());
      topSlot.replaceChildren();
      root.querySelectorAll(".invalid").forEach((element) => element.classList.remove("invalid"));
      for (const message of messages) {
        const split = message.indexOf(": ");
        const label = split > 0 ? message.slice(0, split) : "";
        const detail = split > 0 ? message.slice(split + 2) : message;
        const key = nearestKey(parsePath(label), (candidate) => registry.has(candidate)) ?? "";
        const element = registry.get(key);
        if (!element) continue;
        if (key === "") {
          topSlot.append(h("div", { class: "msg" }, friendly(detail)));
          continue;
        }
        element.classList.add("invalid");
        element.querySelector(":scope > .msgs")?.append(h("div", { class: "msg" }, friendly(detail)));
      }
    },

    focusFirstProblem() {
      const first = root.querySelector<HTMLElement>(".field.invalid, .invalid");
      if (!first) return;
      first.scrollIntoView({ block: "center", behavior: "smooth" });
      first.querySelector<HTMLElement>("[data-input]")?.focus({ preventScroll: true });
    },
  };
}
