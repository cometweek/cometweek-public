"use client"

import { useState } from "react"
import type { FormEvent } from "react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

type LoginFormProps = React.ComponentProps<"div"> & {
  onLogin?: (credentials: { email: string; password: string }) => Promise<void> | void
  error?: string | null
  submitting?: boolean
  title?: string
  description?: string
  /** 이메일 입력칸 위에 붙이는 다른 로그인 방법. */
  header?: React.ReactNode
  /** 로그인 단추 아래에 붙이는 다른 로그인 방법. */
  footer?: React.ReactNode
}

export function LoginForm({
  className,
  onLogin,
  error,
  submitting = false,
  title = "Login to your account",
  description = "Enter your email below to login to your account",
  header,
  footer,
  ...props
}: LoginFormProps) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    await onLogin?.({ email: email.trim(), password })
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>
            {description}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {header && <div className="mb-5">{header}</div>}
          <form onSubmit={handleSubmit}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="email">이메일</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  placeholder="m@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={submitting}
                  required
                />
              </Field>
              <Field>
                <div className="flex items-center">
                  <FieldLabel htmlFor="password">비밀번호</FieldLabel>
                  <a
                    href="#"
                    className="ml-auto inline-block text-sm underline-offset-4 hover:underline"
                  >
                    비밀번호 찾기
                  </a>
                </div>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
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
                  {submitting ? "로그인하는 중..." : "로그인"}
                </Button>
              </Field>
            </FieldGroup>
          </form>
          {footer && <div className="mt-5">{footer}</div>}
        </CardContent>
      </Card>
    </div>
  )
}
