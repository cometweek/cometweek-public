"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AddressBookManager } from "@/components/address-book-manager";
import { useAppStore } from "@/store/app-store";

export default function AdminAddressBookPage() {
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
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col p-4 md:p-6">
      <AddressBookManager />
    </main>
  );
}
