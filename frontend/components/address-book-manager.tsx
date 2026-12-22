"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { buildApiUrl } from "@/lib/api";
import { useAppStore } from "@/store/app-store";

type AddressBookEntry = {
  name: string | null;
  email: string;
  team: string | null;
  role_: string | null;
};

type AddressBookState =
  | { status: "loading" }
  | { status: "ready"; entries: AddressBookEntry[] }
  | { status: "login_required" }
  | { status: "error"; message: string };

async function fetchAddressBook(accessToken: string): Promise<AddressBookState> {
  try {
    const response = await fetch(buildApiUrl("/mail/address-book"), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (response.status === 401 || response.status === 403) return { status: "login_required" };
    if (!response.ok) return { status: "error", message: "주소록을 불러오지 못했습니다." };
    const entries = (await response.json()) as AddressBookEntry[];
    return { status: "ready", entries };
  } catch {
    return {
      status: "error",
      message: "서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    };
  }
}

export function AddressBookManager() {
  const accessToken = useAppStore((state) => state.accessToken);
  const [loaded, setLoaded] = useState<AddressBookState>({ status: "loading" });

  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    void fetchAddressBook(accessToken).then((result) => {
      if (active) setLoaded(result);
    });
    return () => {
      active = false;
    };
  }, [accessToken]);

  const view: AddressBookState = accessToken ? loaded : { status: "login_required" };

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end gap-4 pt-16 md:pt-20">
        <h1 className="text-6xl leading-none font-bold tracking-tight md:text-7xl">주소록 관리</h1>
        <Link href="/admin/mail" className={buttonVariants({ variant: "outline", size: "sm" })}>
          메일 관리로 돌아가기
        </Link>
      </header>

      {view.status === "ready" && view.entries.length > 0 ? (
        <div className="rounded-xl border border-border bg-card p-2 text-card-foreground">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>이름</TableHead>
                <TableHead>이메일</TableHead>
                <TableHead>팀</TableHead>
                <TableHead>담당</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {view.entries.map((entry) => (
                <TableRow key={entry.email}>
                  <TableCell className="font-medium">{entry.name ?? "-"}</TableCell>
                  <TableCell>{entry.email}</TableCell>
                  <TableCell>{entry.team ?? "-"}</TableCell>
                  <TableCell>{entry.role_ ?? "-"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-border p-6 text-sm text-muted-foreground">
          {view.status === "loading" && <p>주소록을 불러오는 중…</p>}
          {view.status === "ready" && <p>아직 등록된 주소가 없습니다.</p>}
          {view.status === "error" && <p role="alert">{view.message}</p>}
          {view.status === "login_required" && (
            <>
              <p role="alert">로그인이 만료되었습니다. 다시 로그인해 주세요.</p>
              <Link href="/login/admin" className={buttonVariants({ size: "sm" })}>
                다시 로그인
              </Link>
            </>
          )}
        </div>
      )}
    </section>
  );
}
