import { Fragment } from "react";
import PageHeader from "@/components/common/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  SHORTCUT_GROUPS,
  keyLabel,
  type T_ShortcutCombo,
} from "@/lib/shortcuts";

const Key = ({ children }: { children: string }) => (
  <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border bg-muted px-1.5 font-mono text-xs font-medium text-foreground shadow-[0_1px_0_0_var(--border)]">
    {children}
  </kbd>
);

const Combo = ({ combo }: { combo: T_ShortcutCombo }) => (
  <span className="inline-flex items-center gap-1">
    {combo.map((token, index) => (
      <Fragment key={`${token}-${index}`}>
        {index > 0 && <span className="text-xs text-muted-foreground">+</span>}
        <Key>{keyLabel(token)}</Key>
      </Fragment>
    ))}
  </span>
);

const Help = () => {
  return (
    <div className="flex flex-1 flex-col px-5 py-2">
      <PageHeader
        title="Help"
        description="Keyboard shortcuts to get around the app faster."
        breadCrumbItems={[
          { title: "Home", link: "/" },
          { title: "Help", link: "/help" },
        ]}
      />

      <div className="grid gap-4 px-0 pb-6 lg:grid-cols-2 lg:px-8">
        {SHORTCUT_GROUPS.map((group) => (
          <Card key={group.id}>
            <CardHeader>
              <CardTitle>{group.title}</CardTitle>
              <CardDescription>{group.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="divide-y">
                {group.shortcuts.map((shortcut) => (
                  <li
                    key={shortcut.description}
                    className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5"
                  >
                    <span className="min-w-0 flex-1 text-sm">
                      {shortcut.description}
                    </span>
                    <span className="flex shrink-0 flex-wrap items-center gap-2">
                      {shortcut.combos.map((combo, index) => (
                        <Fragment key={combo.join("+")}>
                          {index > 0 && (
                            <span className="text-xs text-muted-foreground">
                              {shortcut.separator ?? "or"}
                            </span>
                          )}
                          <Combo combo={combo} />
                        </Fragment>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>

      <p className="px-0 pb-6 text-xs text-muted-foreground lg:px-8">
        Shortcuts are paused while you are typing in a field, so they never
        interrupt your entry. Press Esc in the billing search box to leave it.
      </p>
    </div>
  );
};

export default Help;
