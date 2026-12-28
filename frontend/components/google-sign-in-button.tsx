"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { buildApiUrl } from "@/lib/api";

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

/** 백엔드에 등록된 구글 클라이언트 ID. 불러오기 전에는 undefined, 등록 전이면 null이다. */
export function useGoogleClientId() {
  const [clientId, setClientId] = useState<string | null>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadConfig() {
      try {
        const response = await fetch(buildApiUrl("/login/google"));
        if (!response.ok) throw new Error("config");
        const data: GoogleLoginConfig = await response.json();
        if (active) setClientId(data.client_id);
      } catch {
        if (active) setFailed(true);
      }
    }
    void loadConfig();
    return () => {
      active = false;
    };
  }, []);

  return { clientId, failed };
}

type GoogleSignInButtonProps = ReturnType<typeof useGoogleClientId> & {
  /** 구글이 준 증명서를 받는다. 누구인지는 백엔드가 확인한다. */
  onCredential: (credential: string) => void;
};

/** 멤버십과 관리자 로그인이 함께 쓰는 구글 로그인 단추. */
export function GoogleSignInButton({ clientId, failed, onCredential }: GoogleSignInButtonProps) {
  const [scriptReady, setScriptReady] = useState(false);
  const [scriptFailed, setScriptFailed] = useState(false);
  const buttonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const google = window.google?.accounts.id;
    if (!clientId || !scriptReady || !google || !buttonRef.current) return;
    google.initialize({ client_id: clientId, callback: ({ credential }) => onCredential(credential) });
    google.renderButton(buttonRef.current, { theme: "outline", size: "large", text: "signin_with", width: 320, locale: "ko" });
  }, [clientId, scriptReady, onCredential]);

  if (failed || scriptFailed || clientId === null) {
    return (
      <p role="alert" className="text-center text-sm text-destructive">
        {clientId === null ? "구글 로그인이 아직 설정되지 않았습니다." : "구글 로그인을 불러오지 못했습니다."}
      </p>
    );
  }

  return (
    <div className="flex min-h-10 justify-center">
      {clientId && (
        <Script
          src="https://accounts.google.com/gsi/client"
          onReady={() => setScriptReady(true)}
          onError={() => setScriptFailed(true)}
        />
      )}
      <div ref={buttonRef} />
    </div>
  );
}
