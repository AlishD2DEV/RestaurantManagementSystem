/**
 * Single source of truth for keyboard shortcuts: the Help page renders
 * SHORTCUT_GROUPS, and the key handlers use the routes and helpers below.
 *
 * Key tokens: "Mod" is Ctrl on Windows/Linux and ⌘ on Mac, "Alt" is ⌥ on Mac,
 * "Left" / "Right" are the arrow keys. Anything else is shown as written.
 */

export const HELP_ROUTE = "/help";

/** Alt + 1 … Alt + 7, in the same order as the sidebar. */
export const NAV_SHORTCUT_ROUTES = [
  "/tables",
  "/orders",
  "/dashboard",
  "/billing",
  "/bill",
  "/product",
  "/category",
] as const;

/** Alt + N on a list page opens that page's create form. */
export const CREATE_ROUTES: Record<string, string> = {
  "/category": "/category/create",
  "/product": "/product/create",
  "/batch": "/batch/create",
  "/offer": "/offer/create",
};

export type T_ShortcutCombo = string[];

export type T_Shortcut = {
  /** Alternative key combinations that do the same thing. */
  combos: T_ShortcutCombo[];
  /** How the combos are joined on screen. Defaults to "or". */
  separator?: "or" | "to";
  description: string;
};

export type T_ShortcutGroup = {
  id: string;
  title: string;
  description: string;
  shortcuts: T_Shortcut[];
};

export const SHORTCUT_GROUPS: T_ShortcutGroup[] = [
  {
    id: "global",
    title: "Everywhere",
    description: "Work on every page after you sign in.",
    shortcuts: [
      {
        combos: [["?"], ["F1"]],
        description: "Open this Help page",
      },
      {
        combos: [["Mod", "B"]],
        description: "Show or hide the sidebar",
      },
      {
        combos: [
          ["Alt", "1"],
          ["Alt", "7"],
        ],
        separator: "to",
        description:
          "Go to Tables, Orders, Dashboard, Billing, Bills, Products, Categories",
      },
      {
        combos: [["Mod", "K"]],
        description: "Open or close Chotu Assistant",
      },
    ],
  },
  {
    id: "lists",
    title: "List pages",
    description: "Categories, Products, Batches and Offers.",
    shortcuts: [
      {
        combos: [["Alt", "N"]],
        description: "Create a new category, product, batch or offer",
      },
    ],
  },
  {
    id: "billing",
    title: "Billing",
    description: "On the billing screen.",
    shortcuts: [
      {
        combos: [["/"]],
        description: "Jump to the product search",
      },
      {
        combos: [["Left"], ["Right"]],
        description: "Previous / next category",
      },
      {
        combos: [["Alt", "C"]],
        description: "Open or close the cart",
      },
      {
        combos: [["Mod", "Enter"]],
        description: "Create the bill (while the cart is open)",
      },
      {
        combos: [["Enter"], ["Space"]],
        description: "Add the focused product to the bill",
      },
    ],
  },
  {
    id: "dialogs",
    title: "Dialogs",
    description: "Cart, edit quantity and receipt windows.",
    shortcuts: [
      {
        combos: [["Esc"]],
        description:
          "Close or cancel (in the billing search box it clears the search)",
      },
      {
        combos: [["Enter"]],
        description: "Save, in the edit quantity dialog",
      },
    ],
  },
];

/* ── Helpers ─────────────────────────────────────────────────────────────── */

export const isMac = (): boolean =>
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent);

/** Turn a key token into the text shown on the key cap. */
export const keyLabel = (token: string): string => {
  const mac = isMac();
  switch (token) {
    case "Mod":
      return mac ? "⌘" : "Ctrl";
    case "Alt":
      return mac ? "⌥" : "Alt";
    case "Left":
      return "←";
    case "Right":
      return "→";
    default:
      return token;
  }
};

/** True while the user is typing, so plain-key shortcuts must stay out of the way. */
export const isEditableTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
};

/** True when focus is inside a dialog, popover, menu or list box. */
export const isInsideOverlay = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  target.closest(
    '[role="dialog"],[role="alertdialog"],[role="menu"],[role="listbox"]',
  ) !== null;
