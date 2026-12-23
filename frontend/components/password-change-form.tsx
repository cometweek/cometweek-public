"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAppStore } from "@/store/app-store";

const MIN_LENGTH = 8;

/** 임시 비밀번호로 처음 로그인한 사람이 새 비밀번호를 정하는 화면. 정해야 로그인이 끝난다. */
export function PasswordChangeForm({ onChanged }: { onChanged?: () => void }) {
  const changePassword = useAppStore((state) => state.changePassword);
  const cancel = useAppStore((state) => state.logout);
  const submitting = useAppStore((state) => state.loggingIn);
  const serverError = useAppStore((state) => state.loginError);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [mismatch, setMismatch] = useState(false);
  const error = mismatch ? "두 비밀번호가 서로 다릅니다." : serverError;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setMismatch(password !== confirmation);
    if (password !== confirmation) return;
    if (await changePassword(password)) onChanged?.();
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>새 비밀번호 정하기</CardTitle>
        <CardDescription>
          임시 비밀번호로 로그인했습니다. 앞으로 쓸 비밀번호를 {MIN_LENGTH}자 이상으로 정해 주세요.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(event) => void handleSubmit(event)}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="new-password">새 비밀번호</FieldLabel>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={MIN_LENGTH}
                maxLength={72}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={submitting}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="new-password-confirmation">새 비밀번호 확인</FieldLabel>
              <Input
                id="new-password-confirmation"
                type="password"
                autoComplete="new-password"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                disabled={submitting}
                required
              />
            </Field>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Field>
              <Button type="submit" disabled={submitting}>
                {submitting ? "저장하는 중…" : "저장하고 들어가기"}
              </Button>
              <Button type="button" variant="ghost" disabled={submitting} onClick={cancel}>
                취소
              </Button>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
