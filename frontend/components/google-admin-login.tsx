"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { buildApiUrl } from "@/lib/api";
import { useAppStore } from "@/store/app-store";

type GoogleIdentity = {
  initialize: (options: { client_id: string; callback: (response: { credential: string }) => void }) => void;
  renderButton: (parent: HTMLElement, options: { theme: string; size: string; text: string; width: number; locale: string }) => void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

type GoogleLoginConfig = { client_id: string | null };

/** 관리자 한 사람만 쓰는 구글 로그인 단추. 누구인지는 백엔드가 확인한다. */
export function GoogleAdminLogin() {
  const router = useRouter();
  const loginAdminWithGoogle = useAppStore((state) => state.loginAdminWithGoogle);
  const linkAdminGoogle = useAppStore((state) => state.linkAdminGoogle);
  const needsLink = useAppStore((state) => state.pendingGoogleCredential !== null);
  const loggingIn = useAppStore((state) => state.loggingIn);
  const clearLoginError = useAppStore((state) => state.clearLoginError);
  const [config, setConfig] = useState<GoogleLoginConfig | null>(null);
  const [failed, setFailed] = useState(false);
  const [scriptReady, setScriptReady] = useState(false);
  const [password, setPassword] = useState("");
  const buttonRef = useRef<HTMLDivElement>(null);
  const clientId = config?.client_id;

  useEffect(() => {
    let active = true;
    async function loadConfig() {
      try {
        const response = await fetch(buildApiUrl("/admin/login/google"));
        if (!response.ok) throw new Error("config");
        const data: GoogleLoginConfig = await response.json();
        if (active) setConfig(data);
      } catch {
        if (active) setFailed(true);
      }
    }
    void loadConfig();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const google = window.google?.accounts.id;
    if (!clientId || !scriptReady || !google || !buttonRef.current) return;
    google.initialize({
      client_id: clientId,
      callback: async ({ credential }) => {
        if (await loginAdminWithGoogle(credential)) router.push("/admin");
      },
    });
    google.renderButton(buttonRef.current, { theme: "outline", size: "large", text: "signin_with", width: 320, locale: "ko" });
  }, [clientId, scriptReady, loginAdminWithGoogle, router]);

  async function handleLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loggingIn) return;
    if (await linkAdminGoogle(password)) router.push("/admin");
  }

  return (
    <div className="flex flex-col items-center gap-2 border-t pt-4">
      <p className="text-xs text-muted-foreground">관리자 전용</p>
      {clientId && (
        <>
          <Script src="https://accounts.google.com/gsi/client" onReady={() => setScriptReady(true)} onError={() => setFailed(true)} />
          <div ref={buttonRef} className="min-h-10" />
        </>
      )}
      {needsLink && (
        <form onSubmit={handleLink} className="flex w-full flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            처음 한 번만 관리자 비밀번호로 구글 계정을 연결합니다. 다음부터는 구글 로그인만으로 들어갑니다.
          </p>
          <Field>
            <FieldLabel htmlFor="admin-link-password">관리자 비밀번호</FieldLabel>
            <Input
              id="admin-link-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={loggingIn}
              required
            />
          </Field>
          <Button type="submit" disabled={loggingIn}>
            {loggingIn ? "연결하는 중..." : "구글 계정 연결"}
          </Button>
        </form>
      )}
      {/* 구글 설정을 등록하기 전까지는 기존 관리자 로그인으로 간다. */}
      {config && !clientId && (
        <Button
          variant="outline"
          type="button"
          className="w-full"
          onClick={() => {
            clearLoginError();
            router.push("/login/admin");
          }}
        >
          관리자 로그인
        </Button>
      )}
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          구글 로그인을 불러오지 못했습니다.
        </p>
      )}
    </div>
  );
}
