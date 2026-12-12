import * as React from "react";

import {
  LayoutDashboardIcon,
  ShoppingCartIcon,
  PackageIcon,
  TagsIcon,
  CalendarClock,
  ReceiptIcon,
  BadgePercentIcon,
  KeyboardIcon,
  LayoutGridIcon,
  ListOrderedIcon,
  UsersRoundIcon,
  UtensilsCrossed,
} from "lucide-react";
import { NavMain } from "@/components/nav-main";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/auth/context/auth-context";

type T_NavItem = {
  title: string;
  url: string;
  icon: typeof LayoutDashboardIcon;
};

// Primary navigation (top).
// The first seven items match the Alt + 1…7 shortcuts (see lib/shortcuts.ts),
// so keep their order if you add or move pages.
const FLOOR_NAV: T_NavItem[] = [
  {
    title: "Tables",
    url: "/tables",
    icon: LayoutGridIcon,
  },
  {
    title: "Orders",
    url: "/orders",
    icon: ListOrderedIcon,
  },
];

const ADMIN_NAV: T_NavItem[] = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: LayoutDashboardIcon,
  },
  {
    title: "Billing",
    url: "/billing",
    icon: ShoppingCartIcon,
  },
  {
    title: "Bills",
    url: "/bill",
    icon: ReceiptIcon,
  },
  {
    title: "Items",
    url: "/product",
    icon: PackageIcon,
  },
  {
    title: "Categories",
    url: "/category",
    icon: TagsIcon,
  },
  {
    title: "Batches",
    url: "/batch",
    icon: CalendarClock,
  },
  {
    title: "Offers",
    url: "/offer",
    icon: BadgePercentIcon,
  },
  {
    title: "Staff",
    url: "/staff",
    icon: UsersRoundIcon,
  },
];

const HELP_NAV: T_NavItem[] = [
  {
    title: "Help",
    url: "/help",
    icon: KeyboardIcon,
  },
];

export function AppSidebar(props: React.ComponentProps<typeof Sidebar>) {
  const { open } = useSidebar();
  const { isAdmin } = useAuth();

  // Waiters only get the floor screens; only an admin/owner sees the
  // dashboard and the management pages.
  const navMain: T_NavItem[] = isAdmin
    ? [...FLOOR_NAV, ...ADMIN_NAV, ...HELP_NAV]
    : [...FLOOR_NAV, ...HELP_NAV];

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            {open && (
              <SidebarMenuButton
                asChild
                className="w-full h-14 flex items-center justify-between hover:bg-transparent active:bg-transparent"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                      <UtensilsCrossed className="size-5" />
                    </span>
                    <span className="truncate text-sm font-semibold tracking-tight">
                      Restaurant
                    </span>
                  </div>
                  <SidebarTrigger />
                </div>
              </SidebarMenuButton>
            )}

            {!open && <SidebarTrigger />}
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <NavMain items={navMain} />
      </SidebarContent>
    </Sidebar>
  );
}
