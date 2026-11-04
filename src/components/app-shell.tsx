import { Outlet } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";

export function AppShell() {
  return (
    <div className="mv-backdrop flex min-h-screen flex-col text-foreground">
      <a
        href="#arbeitsbereich"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:shadow"
      >
        Zum Inhalt springen
      </a>
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
      <Toaster theme="dark" />
    </div>
  );
}

export default AppShell;
