"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import type { AgentMember } from "@/components/agent-office";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { buildApiUrl } from "@/lib/api";
import { useAppStore } from "@/store/app-store";

const MAX_MESSAGE_LENGTH = 200;

/** 오케스트레이터에게 할 일을 적으면 담당 에이전트와 그 화면으로 가는 단추를 보여준다. */
export function OrchestratorPanel() {
  const accessToken = useAppStore((state) => state.accessToken);
  const [message, setMessage] = useState("");
  const [agents, setAgents] = useState<AgentMember[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim() || sending) return;

    setSending(true);
    setAgents(null);
    setError(null);
    try {
      const response = await fetch(buildApiUrl("/admin/orchestrator"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken ?? ""}` },
        body: JSON.stringify({ message }),
      });
      if (!response.ok) {
        const body: { detail?: unknown } = await response.json().catch(() => ({}));
        setError(typeof body.detail === "string" ? body.detail : "담당자를 찾지 못했습니다. 다시 시도해 주세요.");
        return;
      }
      setAgents((await response.json()) as AgentMember[]);
    } catch {
      setError("백엔드 서버에 연결할 수 없습니다.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        <Label htmlFor="orchestrator-message">무엇을 도와드릴까요?</Label>
        <div className="flex gap-2">
          <Input
            id="orchestrator-message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder="예: 메일 보내고 싶어"
          />
          <Button type="submit" disabled={sending || !message.trim()}>
            {sending ? "찾는 중…" : "요청"}
          </Button>
        </div>
      </form>

      <div aria-live="polite" className="flex flex-col gap-2 text-sm">
        {error && <p className="text-destructive">{error}</p>}
        {agents?.length === 0 && (
          <p className="text-muted-foreground">맡을 담당자가 없습니다. 메일, 사주, 게임 개발 중에서 요청해 주세요.</p>
        )}
        {agents?.map((agent) => (
          <div key={agent.agent_id} className="flex items-center justify-between gap-2 rounded-lg border border-border p-2">
            <p>
              <span className="font-semibold">{agent.name}</span>
              <span className="text-muted-foreground"> · {agent.role}</span>
            </p>
            {agent.workspace && (
              <Link href={agent.workspace.path} className={buttonVariants({ size: "sm" })}>
                {agent.workspace.label}
              </Link>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
