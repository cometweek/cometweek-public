"use client";

import { useEffect, type ReactNode } from "react";
import { MailModal } from "@/components/mail-modal";
import { NavigationHeader } from "@/components/navigation";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { listenForLogout, useAppStore } from "@/store/app-store";

export function AppShell({ children }: { children: ReactNode }) {
  const darkMode = useAppStore((state) => state.darkMode);

  useEffect(() => {
    void useAppStore.persist.rehydrate();
    return listenForLogout();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  return (
    <div className="relative isolate flex min-h-svh flex-col bg-background text-foreground">
      {/* 모든 화면의 배경. 라이트 모드는 낮, 다크 모드는 밤하늘 그림이고, 넓은 화면에서는 헤더(91px) 아래부터 채운다. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-[url(/images/day-sky.webp)] bg-cover bg-center md:top-[91px] dark:bg-[url(/images/night-sky.webp)]"
      />
      <NavigationHeader />
      <PageBreadcrumb />

      <div className="flex flex-1 gap-6 p-6">
        {children}
      </div>

      <MailModal recipientEmail="well@cometweek.com" />
    </div>
  );
}
