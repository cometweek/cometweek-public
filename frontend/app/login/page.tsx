"use client";

import { useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { GoogleSignInButton, useGoogleClientId } from "@/components/google-sign-in-button";
import { LoginForm } from "@/components/login-form";
import { PasswordChangeForm } from "@/components/password-change-form";
import { Button } from "@/components/ui/button";
import { FieldSeparator } from "@/components/ui/field";
import { buildApiUrl } from "@/lib/api";
import { useAppStore } from "@/store/app-store";

/** 로그인한 사람이 처음 볼 화면. 작업장 팀원인지는 백엔드가 확인하고, 팀원이 아니면(403) 홈으로 보낸다. */
async function getFirstPage(): Promise<"/workplace" | "/"> {
  try {
    const response = await fetch(buildApiUrl("/workplace/heartbeat"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${useAppStore.getState().accessToken ?? ""}`,
      },
      body: JSON.stringify({ is_away: false }),
    });
    if (response.status !== 403) return "/workplace";
    useAppStore.setState({ workplaceDenied: true });
    return "/";
  } catch {
    // 연결 오류는 작업장 화면이 알려준다.
    return "/workplace";
  }
}

export default function LoginPage() {
  const router = useRouter();
  const google = useGoogleClientId();
  const login = useAppStore((state) => state.login);
  const loginWithGoogle = useAppStore((state) => state.loginWithGoogle);
  const loggingIn = useAppStore((state) => state.loggingIn);
  const loginError = useAppStore((state) => state.loginError);
  const clearLoginError = useAppStore((state) => state.clearLoginError);

  const mustChangePassword = useAppStore((state) => state.pendingCredentials !== null);

  const handleGoogleLogin = useCallback(
    async (credential: string) => {
      if (await loginWithGoogle(credential)) router.push(await getFirstPage());
    },
    [loginWithGoogle, router]
  );

  async function handleLogin(credentials: { email: string; password: string }) {
    const ok = await login(credentials);
    if (ok) {
      router.push(await getFirstPage());
    }
  }

  async function openFirstPage() {
    router.push(await getFirstPage());
  }

  if (mustChangePassword) {
    return (
      <main className="flex flex-1 items-center justify-center p-4">
        <PasswordChangeForm onChanged={() => void openFirstPage()} />
      </main>
    );
  }

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="flex w-full max-w-sm flex-col gap-3">
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          className="w-fit"
          render={<Link href="/" onClick={clearLoginError} />}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          메인으로 돌아가기
        </Button>
        <LoginForm
          onLogin={handleLogin}
          error={loginError}
          submitting={loggingIn}
          title="멤버십 로그인"
          description="멤버십에 등록된 Google 계정이나 이메일로 로그인합니다."
          header={
            <div className="flex flex-col gap-5">
              <GoogleSignInButton {...google} onCredential={handleGoogleLogin} />
              <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">이메일 로그인</FieldSeparator>
            </div>
          }
          footer={
            <div className="flex flex-col gap-5">
              <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">관리자 전용</FieldSeparator>
              <Button
                variant="outline"
                nativeButton={false}
                className="w-full"
                render={<Link href="/login/admin" onClick={clearLoginError} />}
              >
                관리자
              </Button>
            </div>
          }
        />
      </div>
    </main>
  );
}
