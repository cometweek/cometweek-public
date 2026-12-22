"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { LoginForm } from "@/components/login-form";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/store/app-store";

export default function AdminLoginPage() {
  const router = useRouter();
  const loginAdmin = useAppStore((state) => state.loginAdmin);
  const loggingIn = useAppStore((state) => state.loggingIn);
  const loginError = useAppStore((state) => state.loginError);
  const clearLoginError = useAppStore((state) => state.clearLoginError);

  async function handleLogin(credentials: { email: string; password: string }) {
    const ok = await loginAdmin(credentials);
    if (ok) {
      router.push("/admin");
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="flex w-full max-w-sm flex-col gap-3">
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          className="w-fit"
          render={<Link href="/login" onClick={clearLoginError} />}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          일반 로그인으로 돌아가기
        </Button>
        <LoginForm
          onLogin={handleLogin}
          error={loginError}
          submitting={loggingIn}
          title="관리자 로그인"
          description="등록된 관리자 이메일과 비밀번호를 입력하세요."
        />
      </div>
    </main>
  );
}
