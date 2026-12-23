"use client";

import { LoginForm } from "@/components/login-form";
import { PasswordChangeForm } from "@/components/password-change-form";
import { TeamWorkplace } from "@/components/team-workplace";
import { useAppStore } from "@/store/app-store";

export default function WorkplacePage() {
  const authHydrated = useAppStore((state) => state.authHydrated);
  const loggedIn = useAppStore((state) => state.loggedIn);
  const login = useAppStore((state) => state.login);
  const loggingIn = useAppStore((state) => state.loggingIn);
  const loginError = useAppStore((state) => state.loginError);

  const mustChangePassword = useAppStore((state) => state.pendingCredentials !== null);

  if (!authHydrated) {
    return null;
  }

  if (mustChangePassword) {
    return (
      <main className="flex flex-1 items-center justify-center p-4">
        <PasswordChangeForm />
      </main>
    );
  }

  // 팀원인지는 백엔드가 확인한다. 여기서는 로그인 여부로 화면만 나눈다.
  if (!loggedIn) {
    return (
      <main className="flex flex-1 items-center justify-center p-4">
        <LoginForm
          className="w-full max-w-sm"
          onLogin={async (credentials) => {
            await login(credentials);
          }}
          error={loginError}
          submitting={loggingIn}
          title="작업장 로그인"
          description="등록된 1팀 팀원만 들어올 수 있습니다."
        />
      </main>
    );
  }

  return (
    <main className="mx-auto -my-4 flex w-full max-w-7xl flex-1 flex-col px-4 md:px-6">
      <TeamWorkplace />
    </main>
  );
}
