"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AgentOffice } from "@/components/agent-office";
import { useAppStore } from "@/store/app-store";

export default function AdminPage() {
  const router = useRouter();
  const isAdmin = useAppStore((state) => state.isAdmin);
  const authHydrated = useAppStore((state) => state.authHydrated);

  useEffect(() => {
    if (authHydrated && !isAdmin) {
      router.replace("/");
    }
  }, [authHydrated, isAdmin, router]);

  if (!authHydrated || !isAdmin) {
    return null;
  }

  return (
    <main className="mx-auto -my-4 flex w-full max-w-7xl flex-1 flex-col px-4 md:px-6">
      <AgentOffice />
    </main>
  );
}
