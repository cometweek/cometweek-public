"use client";

import { useCallback, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { GoogleSignInButton, type useGoogleClientId } from "@/components/google-sign-in-button";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAppStore } from "@/store/app-store";

/** 관리자 한 사람만 쓰는 구글 로그인. Cloudflare Zero Trust로 바꾸기 전까지 쓴다. */
export function GoogleAdminLogin(google: ReturnType<typeof useGoogleClientId>) {
  const router = useRouter();
  const loginAdminWithGoogle = useAppStore((state) => state.loginAdminWithGoogle);
  const linkAdminGoogle = useAppStore((state) => state.linkAdminGoogle);
  const needsLink = useAppStore((state) => state.pendingGoogleCredential !== null);
  const loggingIn = useAppStore((state) => state.loggingIn);
  const [password, setPassword] = useState("");

  const handleCredential = useCallback(
    async (credential: string) => {
      if (await loginAdminWithGoogle(credential)) router.push("/admin");
    },
    [loginAdminWithGoogle, router]
  );

  async function handleLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loggingIn) return;
    if (await linkAdminGoogle(password)) router.push("/admin");
  }

  return (
    <div className="flex flex-col gap-4">
      <GoogleSignInButton {...google} onCredential={handleCredential} />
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
    </div>
  );
}
