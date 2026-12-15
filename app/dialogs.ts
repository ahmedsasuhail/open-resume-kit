// The two dialogs: a yes/no question, and the welcome note. Both use the browser's own <dialog> element, which
// traps focus, closes on Escape and dims the page behind it.

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export interface ConfirmOptions {
  title: string;
  body: string;
  /** The label of the button that goes ahead. */
  ok: string;
}

/** Ask a question. Resolves to true if the person chose to go ahead. */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  const dialog = byId<HTMLDialogElement>("confirm");
  byId("confirm-title").textContent = options.title;
  byId("confirm-body").textContent = options.body;
  const ok = byId<HTMLButtonElement>("confirm-ok");
  const cancel = byId<HTMLButtonElement>("confirm-cancel");
  ok.textContent = options.ok;

  return new Promise((resolve) => {
    const finish = (answer: boolean) => {
      ok.onclick = cancel.onclick = dialog.onclick = dialog.oncancel = null;
      if (dialog.open) dialog.close();
      resolve(answer);
    };
    ok.onclick = () => finish(true);
    cancel.onclick = () => finish(false);
    dialog.oncancel = () => finish(false); // the Escape key
    dialog.onclick = (event) => {
      if (event.target === dialog) finish(false); // a click on the dimmed background
    };
    dialog.showModal();
    cancel.focus();
  });
}

const WELCOME_KEY = "open-resume-kit:welcome";

/** The welcome note. It opens by itself the first time, and again whenever the help button is pressed. */
export function setupWelcome(): { open: () => void; showFirstTime: () => void } {
  const dialog = byId<HTMLDialogElement>("welcome");
  const open = () => {
    if (!dialog.open) dialog.showModal();
  };
  byId("welcome-ok").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => localStorage.setItem(WELCOME_KEY, "seen"));
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  return {
    open,
    showFirstTime: () => {
      if (localStorage.getItem(WELCOME_KEY) === null) open();
    },
  };
}
