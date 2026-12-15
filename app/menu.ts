// Dropdown menus (Tools, Save). Click the button to open, click an item, press Escape or click elsewhere to close.
// The arrow keys move between items. Each menu is a `.menu` holding a button with aria-haspopup and a `.menu-list`.

export function setupMenus(): void {
  const menus = [...document.querySelectorAll<HTMLElement>(".menu")];

  const parts = (menu: HTMLElement) => ({
    button: menu.querySelector<HTMLButtonElement>("button[aria-haspopup]")!,
    list: menu.querySelector<HTMLElement>(".menu-list")!,
  });
  const items = (list: HTMLElement) => [...list.querySelectorAll<HTMLButtonElement>("button.menu-item:not(:disabled)")];

  /** Keep the open menu on the screen, whatever the screen width and wherever its button is. */
  function keepOnScreen(list: HTMLElement) {
    list.style.transform = "";
    const box = list.getBoundingClientRect();
    const margin = 8;
    let shift = 0;
    if (box.right > innerWidth - margin) shift = innerWidth - margin - box.right;
    if (box.left + shift < margin) shift = margin - box.left;
    if (shift !== 0) list.style.transform = `translateX(${shift}px)`;
  }

  function close(menu: HTMLElement, returnFocus = false) {
    const { button, list } = parts(menu);
    if (list.hidden) return;
    list.hidden = true;
    list.style.transform = "";
    button.setAttribute("aria-expanded", "false");
    if (returnFocus) button.focus();
  }

  function open(menu: HTMLElement) {
    for (const other of menus) if (other !== menu) close(other);
    const { button, list } = parts(menu);
    list.hidden = false;
    keepOnScreen(list);
    button.setAttribute("aria-expanded", "true");
    items(list)[0]?.focus();
  }

  for (const menu of menus) {
    const { button, list } = parts(menu);
    button.addEventListener("click", () => (list.hidden ? open(menu) : close(menu)));
    // An item closes the menu; the action itself is attached elsewhere with its own click listener.
    list.addEventListener("click", (event) => {
      if ((event.target as HTMLElement).closest("button.menu-item")) close(menu);
    });
    menu.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        close(menu, true);
        return;
      }
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      if (list.hidden) {
        open(menu);
        return;
      }
      const all = items(list);
      const at = all.indexOf(document.activeElement as HTMLButtonElement);
      const next = event.key === "ArrowDown" ? (at + 1) % all.length : (at - 1 + all.length) % all.length;
      all[next]?.focus();
    });
  }

  document.addEventListener("click", (event) => {
    for (const menu of menus) if (!menu.contains(event.target as Node)) close(menu);
  });
}
