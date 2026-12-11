import { AppSidebar } from "@/components/app-sidebar";
import Header from "@/components/header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useGlobalShortcuts } from "@/hooks/use-global-shortcuts";
import ChatDrawer from "@/pages/chatbot/components/chat-drawer";
import { Outlet } from "react-router-dom";

export default function LayoutPage() {
  useGlobalShortcuts();

  return (
    <SidebarProvider className="overflow-hidden h-svh">
      <AppSidebar />
      <SidebarInset className="overflow-hidden flex h-svh flex-col">
        <Header />
        {/* FIX: overflow-hidden -> overflow-y-auto, suruma dashboard vertical scroll */}
        <div className="flex flex-1 min-h-0 flex-col overflow-y-auto [scrollbar-gutter:stable] overscroll-contain">
          <Outlet />
        </div>
      </SidebarInset>
      {/* Chat assistant: floating button + drawer on every page */}
      <ChatDrawer />
    </SidebarProvider>
  );
}
