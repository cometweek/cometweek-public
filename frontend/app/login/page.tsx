"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { GoogleAdminLogin } from "@/components/google-admin-login";
import { LoginForm } from "@/components/login-form";
import { PasswordChangeForm } from "@/components/password-change-form";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/store/app-store";

export default function LoginPage() {
  const router = useRouter();
  const login = useAppStore((state) => state.login);
  const loggingIn = useAppStore((state) => state.loggingIn);
  const loginError = useAppStore((state) => state.loginError);
  const clearLoginError = useAppStore((state) => state.clearLoginError);

  const mustChangePassword = useAppStore((state) => state.pendingCredentials !== null);

  async function handleLogin(credentials: { email: string; password: string }) {
    const ok = await login(credentials);
    if (ok) {
      router.push("/");
    }
  }

  if (mustChangePassword) {
    return (
      <main className="flex flex-1 items-center justify-center p-4">
        <PasswordChangeForm onChanged={() => router.push("/")} />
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
          title="팀원 · 방문자 로그인"
          description="등록된 이메일과 비밀번호를 입력하세요."
          footer={<GoogleAdminLogin />}
        />
      </div>
    </main>
  );
}
