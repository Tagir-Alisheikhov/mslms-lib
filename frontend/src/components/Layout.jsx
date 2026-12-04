import { Outlet } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AudioProvider } from "@/components/audio/AudioProvider";
import { AudioBar } from "@/components/audio/AudioBar";

export function Layout() {
  return (
    <AudioProvider>
      <div className="flex min-h-screen flex-col bg-background">
        <SiteHeader />
        <AudioBar />
        <main className="flex-1">
          <Outlet />
        </main>
        <SiteFooter />
      </div>
    </AudioProvider>
  );
}