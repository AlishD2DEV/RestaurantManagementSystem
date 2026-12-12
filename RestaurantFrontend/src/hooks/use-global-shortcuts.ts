import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/context/auth-context";
import {
  CREATE_ROUTES,
  HELP_ROUTE,
  NAV_SHORTCUT_ROUTES,
  isEditableTarget,
} from "@/lib/shortcuts";

/**
 * Shortcuts that work on every page after sign-in: open Help, jump to a page
 * with Alt + 1…7, and create a new record with Alt + N on a list page.
 *
 * They are ignored while the user is typing in a field, so a stray key never
 * throws away a half-filled form. Billing-only shortcuts live in useBilling.
 */
export function useGlobalShortcuts() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { isAdmin } = useAuth();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat) return;

      // Mod + K → toggle the chat assistant. Checked before the editable
      // guard on purpose: it must work from inside any field (the chat
      // textarea itself uses Enter to send).
      if (
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        !event.shiftKey &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        window.dispatchEvent(new CustomEvent("possify:toggle-chat"));
        return;
      }

      if (isEditableTarget(event.target)) return;

      // F1 or "?" → Help
      const plain = !event.ctrlKey && !event.metaKey && !event.altKey;
      if (event.key === "F1" || (event.key === "?" && plain)) {
        event.preventDefault();
        navigate(HELP_ROUTE);
        return;
      }

      // Alt + … (no Ctrl / ⌘ / Shift)
      if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
      }

      // `code` instead of `key`: on a Mac, Option + 1 types a symbol.
      const digit = /^Digit([1-7])$/.exec(event.code);
      if (digit) {
        const target = NAV_SHORTCUT_ROUTES[Number(digit[1]) - 1];
        // The dashboard shortcut is admin-only; waiters never see it.
        if (target === "/dashboard" && !isAdmin) return;
        event.preventDefault();
        navigate(target);
        return;
      }

      if (event.code === "KeyN") {
        const createRoute = CREATE_ROUTES[pathname.replace(/\/+$/, "")];
        if (createRoute) {
          event.preventDefault();
          navigate(createRoute);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navigate, pathname, isAdmin]);
}
