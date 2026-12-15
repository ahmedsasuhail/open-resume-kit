// "Edit fields" mode: a form with one input per field. It edits the same data as the JSON mode.
//
// The form is built again only when the shape changes (add, remove, move, load). While you type, it only
// writes into the data, so the cursor never jumps. Limits come from the schema (limits.ts). Problems found by
// the checks are shown under the field they belong to, in plain language (messages.ts).
//
// Every field has the same shape: a label row (label on the left; counter and buttons on the right),
// the input, then any problem. That keeps rows lined up whatever is in them.

import { isRequired, limitsAt } from "./limits";
import { parsePath } from "./locate";
import { describeProblem, readPageProblem } from "./messages";
import { getAt, moveItem, nearestKey, pathKey, removeAt, setAt, type Path } from "./paths";

type Model = Record<string, unknown>;
type Child = Node | string | null | false;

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
  autocomplete?: string;
  /** Width in the grid: "half" (default), "full" (the whole row) or "third" (three across, for a role's dates). */
  width?: "half" | "full" | "third";
  /** On a narrow screen, give this field a whole row (the first of a group of "third" fields). */
  lead?: boolean;
  /** Buttons shown on the right of the label row (for a bullet: up, down, remove). */
  tools?: HTMLElement[];
}

export interface Fields {
  /** Build the form from the data. */
  render(model: Model): void;
  /** Show problems under their fields. Messages look like "experience[0].title: must not be empty". */
  showProblems(messages: string[]): void;
  /** Show every problem (also on new, empty fields), scroll to the first one and focus it. */
  focusFirstProblem(): void;
}

/** Problems worth showing at once, even while the person is still typing in the field. */
const SHOW_WHILE_TYPING = /^must be at most|^must not contain/;

export function createFields(root: HTMLElement, onChange: (model: Model) => void): Fields {
  let model: Model = {};
  /** Elements that can show a problem, by path key: fields and cards. */
  let registry = new Map<string, HTMLElement>();
  let pendingFocus: string | null = null;

  // A new item starts empty and therefore invalid. Its problems stay quiet until the person has typed in
  // the field or asks for them ("Go to first problem"), so adding a role does not start with a wall of red.
  const fresh = new Set<string>();
  const touched = new Set<string>();
  let focusedKey: string | null = null;
  let lastMessages: string[] = [];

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

  /** The label row: label (and "optional") on the left, counter and buttons on the right. */
  function labelRow(label: string, id: string, optional: boolean, ...meta: Child[]): HTMLElement {
    return h(
      "div",
      { class: "field-top" },
      h("label", { for: id }, label, optional && h("span", { class: "tag" }, "optional")),
      h("span", { class: "meta" }, ...meta),
    );
  }

  const idFor = (path: Path) => `f-${pathKey(path).replace(/\./g, "-")}`;

  function text(options: TextOptions): HTMLElement {
    const { label, path, type = "text", multiline = false } = options;
    const key = pathKey(path);
    const limits = limitsAt(path);
    // Only object keys can be optional. A list item (such as a bullet) is never left out.
    const optional = typeof path[path.length - 1] === "string" && !isRequired(path);
    const current = getAt(model, path);
    const value = current === undefined || current === null ? "" : String(current);
    const id = idFor(path);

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

    /** Write what is in the box into the data. */
    const store = (raw: string) => {
      if (type === "number") {
        if (raw === "") removeAt(model, path);
        else setAt(model, path, Number(raw));
      } else if (optional && raw.trim() === "") {
        removeAt(model, path); // an empty optional field is left out of the JSON
      } else {
        setAt(model, path, raw);
      }
      showCount();
      changed();
    };
    input.addEventListener("input", () => {
      touched.add(key);
      store(input.value);
    });
    input.addEventListener("focus", () => (focusedKey = key));
    input.addEventListener("blur", () => {
      if (focusedKey === key) focusedKey = null;
      touched.add(key);
      // Spaces and line breaks around and inside the text are tidied up, not reported as problems.
      if (type !== "number" && type !== "month") {
        const tidied = input.value.replace(/\s+/g, " ").trim();
        if (tidied !== input.value) {
          input.value = tidied;
          store(tidied);
        }
      }
      applyProblems(); // problems for this field are shown once the person has left it
    });

    return register(
      path,
      h(
        "div",
        { class: `field ${options.width ?? "half"}${options.lead ? " lead" : ""}` },
        labelRow(label, id, optional, count, ...(options.tools ?? [])),
        input,
      ),
    );
  }

  /** A card for one item of a list, with move and remove buttons. The label is for screen readers only. */
  function card(label: string, path: Path, tools: Child[], ...body: Child[]): HTMLElement {
    return register(
      path,
      h(
        "div",
        { class: "card", role: "group", "aria-label": label },
        h("div", { class: "card-head" }, h("span", { class: "tools" }, ...tools)),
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
            const itemPath = [...listPath, target.length - 1];
            fresh.add(pathKey(itemPath));
            pendingFocus = pathKey([...itemPath, ...(focusField ? [focusField] : [])]);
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
      "Basic information",
      ["basics"],
      h(
        "p",
        { class: "note" },
        "The part recruiters read first. Double-check your own name; it happens more than you'd think.",
      ),
      h(
        "div",
        { class: "grid cols-2" },
        text({ label: "Full name", path: at("name"), placeholder: "Jane Doe" }),
        text({ label: "Job title", path: at("title"), placeholder: "Software Engineer" }),
        text({ label: "Email", path: at("email"), type: "email", placeholder: "jane.doe@example.com" }),
        text({ label: "Phone", path: at("phone"), type: "tel", placeholder: "+1 555 010 0000" }),
        text({ label: "Location", path: at("location"), placeholder: "City, Country", width: "full" }),
        text({ label: "LinkedIn", path: at("linkedin"), placeholder: "https://www.linkedin.com/in/jane-doe" }),
        text({ label: "GitHub", path: at("github"), placeholder: "https://github.com/jane-doe" }),
      ),
    );
  }

  function summary(): HTMLElement {
    return section(
      "Summary",
      ["summary"],
      h(
        "p",
        { class: "note" },
        "Your elevator pitch in two or three lines: short enough to finish before the lift reaches the top floor.",
      ),
      text({
        label: "Your summary",
        path: ["summary"],
        multiline: true,
        rows: 4,
        width: "full",
        placeholder:
          "Software engineer with 5 years of experience building web products. Strong in TypeScript and the cloud, focused on reliable, well-tested features.",
      }),
    );
  }

  /**
   * The end date, and the "I currently work here" box under the dates. Ticking it stores "Present", which is
   * what the resume shows. The date box keeps its size and then reads "Present", so the row does not jump.
   */
  function endFields(rolePath: Path): HTMLElement[] {
    const path = [...rolePath, "end"];
    const id = idFor(path);
    const present = getAt(model, path) === "Present";
    let lastMonth = present ? "" : String(getAt(model, path) ?? "");

    const input = h("input", { id, type: "month", "data-input": "", placeholder: "YYYY-MM" });
    const toggle = h("input", { type: "checkbox", checked: present, id: `${id}-present` });
    const show = () => {
      if (toggle.checked) {
        input.type = "text"; // a month box cannot display the word "Present"
        input.value = "Present";
        input.disabled = true;
      } else {
        input.type = "month";
        input.disabled = false;
        input.value = lastMonth;
      }
    };
    show();
    toggle.addEventListener("change", () => {
      show();
      setAt(model, path, toggle.checked ? "Present" : lastMonth);
      changed();
    });
    input.addEventListener("input", () => {
      lastMonth = input.value;
      setAt(model, path, input.value);
      touched.add(pathKey(path));
      changed();
    });
    input.addEventListener("blur", () => {
      touched.add(pathKey(path));
      applyProblems();
    });

    const field = register(path, h("div", { class: "field third" }, labelRow("End Date", id, false), input));
    const current = h("label", { class: "check full", for: `${id}-present` }, toggle, "I currently work here");
    return [field, current];
  }

  function role(index: number): HTMLElement {
    const base: Path = ["experience", index];
    const at = (key: string): Path => [...base, key];
    const bullets = (getAt(model, at("bullets")) as unknown[] | undefined) ?? [];
    return card(
      `Role ${index + 1}`,
      base,
      itemTools(["experience"], index, "role", true),
      h(
        "div",
        { class: "grid cols-6" },
        text({ label: "Job title", path: at("title"), placeholder: "Software Engineer" }),
        text({ label: "Company", path: at("company"), placeholder: "Acme Inc." }),
        text({ label: "Location", path: at("location"), placeholder: "City, Country", width: "third", lead: true }),
        text({ label: "Start Date", path: at("start"), type: "month", width: "third" }),
        ...endFields(base),
      ),
      register(
        at("bullets"),
        h(
          "div",
          { class: "bullets" },
          h(
            "div",
            { class: "subhead" },
            h("strong", {}, "Achievements"),
            h("span", {}, "Open with a verb (Built, Led, Cut) and keep it to one idea each."),
          ),
          ...bullets.map((_, bulletIndex) => bullet(index, bulletIndex)),
          addButton(at("bullets"), "achievement", () => ""),
        ),
      ),
    );
  }

  function bullet(roleIndex: number, index: number): HTMLElement {
    const listPath: Path = ["experience", roleIndex, "bullets"];
    return text({
      label: "Achievement",
      path: [...listPath, index],
      multiline: true,
      rows: 2,
      width: "full",
      placeholder: "Built a feature that cut page load time by 30%",
      tools: itemTools(listPath, index, "achievement"),
    });
  }

  function experience(): HTMLElement {
    const roles = (getAt(model, ["experience"]) as unknown[] | undefined) ?? [];
    return section(
      "Experience",
      ["experience"],
      h("p", { class: "note" }, "Newest first. Lead with your best work; there is no page two to hide it on."),
      ...roles.map((_, index) => role(index)),
      addButton(["experience"], "role", () => EMPTY.role, "title"),
    );
  }

  function skills(): HTMLElement {
    const rows = (getAt(model, ["skills"]) as { items?: unknown }[] | undefined) ?? [];
    return section(
      "Skills",
      ["skills"],
      h(
        "p",
        { class: "note" },
        "One group per row, items separated by commas. If you would be nervous being quizzed on it, leave it out.",
      ),
      ...rows.map((row, index) => {
        const base: Path = ["skills", index];
        const itemsPath: Path = [...base, "items"];
        const key = pathKey(itemsPath);
        const id = idFor(itemsPath);
        const input = h("input", {
          id,
          type: "text",
          "data-input": "",
          value: Array.isArray(row.items) ? row.items.join(", ") : "",
          placeholder: "TypeScript, Python, SQL",
          autocomplete: "off",
        });
        input.addEventListener("input", () => {
          touched.add(key);
          setAt(
            model,
            itemsPath,
            input.value
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean),
          );
          changed();
        });
        input.addEventListener("focus", () => (focusedKey = key));
        input.addEventListener("blur", () => {
          if (focusedKey === key) focusedKey = null;
          touched.add(key);
          applyProblems();
        });
        return register(
          base,
          h(
            "div",
            { class: "skill" },
            h(
              "div",
              { class: "grid cols-3" },
              text({ label: "Group", path: [...base, "label"], placeholder: "Languages" }),
              register(itemsPath, h("div", { class: "field double" }, labelRow("Items", id, false), input)),
            ),
            h("div", { class: "tools" }, ...itemTools(["skills"], index, "skill group")),
          ),
        );
      }),
      addButton(["skills"], "skill group", () => EMPTY.skill, "label"),
    );
  }

  function certifications(): HTMLElement {
    const list = (getAt(model, ["certifications"]) as unknown[] | undefined) ?? [];
    return section(
      "Certifications",
      ["certifications"],
      h("p", { class: "note" }, "Keep the ones you would happily put on a wall. Four is plenty."),
      ...list.map((_, index) => {
        const base: Path = ["certifications", index];
        return card(
          `Certification ${index + 1}`,
          base,
          itemTools(["certifications"], index, "certification"),
          h(
            "div",
            { class: "grid cols-2" },
            text({ label: "Name", path: [...base, "name"], placeholder: "Cloud Practitioner" }),
            text({
              label: "Short description",
              path: [...base, "description"],
              placeholder: "Foundational cloud skills",
            }),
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
      h("p", { class: "note" }, "Where it all started. Degree, school and years are enough."),
      ...list.map((_, index) => {
        const base: Path = ["education", index];
        return card(
          `Education ${index + 1}`,
          base,
          itemTools(["education"], index, "education entry"),
          h(
            "div",
            { class: "grid cols-2" },
            text({ label: "Degree", path: [...base, "degree"], placeholder: "BSc Computer Science" }),
            text({ label: "School", path: [...base, "school"], placeholder: "Example University" }),
            text({ label: "Start year", path: [...base, "start"], type: "number", placeholder: "2015" }),
            text({ label: "End year", path: [...base, "end"], type: "number", placeholder: "2019" }),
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

  const isEmpty = (value: unknown) =>
    value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0);

  /** The small red message under a field: an icon and a sentence that says what to do. */
  function message(wording: string): HTMLElement {
    return h(
      "div",
      { class: "msg" },
      h("span", { class: "msg-icon", "aria-hidden": "true" }, "!"),
      h("span", {}, wording),
    );
  }

  /** The banner for problems with the whole page. */
  function pageBanner(detail: string): HTMLElement {
    const { over, lines } = readPageProblem(detail);
    if (over === null) {
      return h("div", { class: "banner" }, h("strong", {}, "Needs attention"), h("p", {}, describeProblem(detail)));
    }
    return h(
      "div",
      { class: "banner" },
      h("strong", {}, "Too long for one page"),
      h(
        "p",
        {},
        `The resume is about ${over} px over the limit, roughly ${lines} line${lines === 1 ? "" : "s"} of text. To fit it:`,
      ),
      h(
        "ul",
        {},
        h("li", {}, "Shorten the summary."),
        h("li", {}, "Remove the weakest bullet of the oldest role."),
        h("li", {}, "Shorten the longest bullets."),
      ),
    );
  }

  function applyProblems() {
    root.querySelectorAll(".msgs").forEach((slot) => slot.replaceChildren());
    topSlot.replaceChildren();
    root.querySelectorAll(".invalid").forEach((element) => {
      element.classList.remove("invalid");
      element.querySelector("[data-input]")?.removeAttribute("aria-invalid");
    });
    for (const raw of lastMessages) {
      const split = raw.indexOf(": ");
      const label = split > 0 ? raw.slice(0, split) : "";
      const detail = split > 0 ? raw.slice(split + 2) : raw;
      const path = parsePath(label);
      const key = nearestKey(path, (candidate) => registry.has(candidate)) ?? "";
      const element = registry.get(key);
      if (!element) continue;
      if (key === "") {
        topSlot.append(pageBanner(detail));
        continue;
      }
      if (key === pathKey(path)) {
        const quiet = [...fresh].some((prefix) => key === prefix || key.startsWith(`${prefix}.`));
        if (quiet && !touched.has(key) && isEmpty(getAt(model, path))) continue; // not typed in yet
        if (key === focusedKey && !SHOW_WHILE_TYPING.test(detail)) continue; // still typing: wait until they leave
      }
      const value = getAt(model, path);
      const wording = describeProblem(detail, {
        length: typeof value === "string" ? [...value].length : undefined,
        empty: isEmpty(value),
      });
      element.classList.add("invalid");
      element.querySelector("[data-input]")?.setAttribute("aria-invalid", "true");
      element.querySelector(":scope > .msgs")?.append(message(wording));
    }
  }

  return {
    render(next) {
      model = next;
      fresh.clear();
      touched.clear();
      build();
    },

    showProblems(messages) {
      lastMessages = messages;
      applyProblems();
    },

    focusFirstProblem() {
      fresh.clear();
      applyProblems();
      const first = root.querySelector<HTMLElement>(".field.invalid, .invalid");
      if (!first) return;
      first.scrollIntoView({ block: "center", behavior: "smooth" });
      first.querySelector<HTMLElement>("[data-input]")?.focus({ preventScroll: true });
    },
  };
}
