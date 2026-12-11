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
import { useTheme } from "@/providers/theme-provider";

const posSidebarData = {
  user: {
    name: "Cashier",
    email: "cashier@yourstore.com",
    avatar: "/avatars/cashier.jpg",
  },

  // Primary navigation (top).
  // The first seven items match the Alt + 1…7 shortcuts (see lib/shortcuts.ts),
  // so keep their order if you add or move pages.
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: LayoutDashboardIcon,
    },
    {
      title: "Categories",
      url: "/category",
      icon: TagsIcon,
    },
    {
      title: "Products",
      url: "/product",
      icon: PackageIcon,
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
      title: "Help",
      url: "/help",
      icon: KeyboardIcon,
    },
  ],
};

export function AppSidebar(props: React.ComponentProps<typeof Sidebar>) {
  const { open } = useSidebar();
  const { theme } = useTheme();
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
                  <img
                    src={
                      theme === "dark"
                        ? "/zippy-nobg.png"
                        : "/zippyblack-nobg.png"
                    }
                    alt="ZIPPY"
                    className="h-10 w-auto max-w-[160px] object-contain"
                  />
                  <SidebarTrigger />
                </div>
              </SidebarMenuButton>
            )}

            {!open && <SidebarTrigger />}
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <NavMain items={posSidebarData.navMain} />
      </SidebarContent>
    </Sidebar>
  );
}
