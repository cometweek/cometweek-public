"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { GoogleAdminLogin } from "@/components/google-admin-login";
import { useGoogleClientId } from "@/components/google-sign-in-button";
import { LoginForm } from "@/components/login-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAppStore } from "@/store/app-store";

export default function AdminLoginPage() {
  const router = useRouter();
  const google = useGoogleClientId();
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
          멤버십 로그인으로 돌아가기
        </Button>
        {/* 구글 설정을 등록하기 전까지는 비밀번호로 로그인한다. */}
        {google.clientId === null ? (
          <LoginForm
            onLogin={handleLogin}
            error={loginError}
            submitting={loggingIn}
            title="관리자 로그인"
            description="등록된 관리자 이메일과 비밀번호를 입력하세요."
          />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>관리자 로그인</CardTitle>
              <CardDescription>관리자로 등록된 Google 계정으로 로그인합니다.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <GoogleAdminLogin {...google} />
              {loginError && (
                <p role="alert" className="text-sm text-destructive">
                  {loginError}
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}
