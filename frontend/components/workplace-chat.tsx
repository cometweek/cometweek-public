"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { MessagesSquare, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buildApiUrl } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

type ChatMessage = {
  message_id: number;
  member_name: string;
  content: string;
  created_at: string;
  is_mine: boolean;
};

type ChatResponse = { messages: ChatMessage[] };

const POLL_INTERVAL_MS = 3_000;

/** 회의실에 앉은 사람이 여는 팀 채팅. 열려 있는 동안 3초마다 새 메시지를 받아온다. */
export function WorkplaceChat({ onClose }: { onClose: () => void }) {
  const accessToken = useAppStore((state) => state.accessToken);
  const logout = useAppStore((state) => state.logout);
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const lastRequestRef = useRef(0);
  const panelRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const request = useCallback(
    async (content?: string) => {
      const requestId = ++lastRequestRef.current;
      try {
        const response = await fetch(buildApiUrl("/workplace/chat"), {
          method: content === undefined ? "GET" : "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken ?? ""}` },
          body: content === undefined ? undefined : JSON.stringify({ content }),
        });
        if (response.status === 401) {
          logout();
          return false;
        }
        const result: ChatResponse & { detail?: unknown } = await response.json();
        if (!response.ok) {
          setError(typeof result.detail === "string" ? result.detail : "메시지를 처리하지 못했습니다.");
          return false;
        }
        // 늦게 도착한 옛 응답이 새 목록을 덮어쓰지 않게 한다.
        if (requestId === lastRequestRef.current) {
          setMessages(result.messages);
          setError(null);
        }
        return true;
      } catch {
        setError("백엔드 서버에 연결할 수 없습니다.");
        return false;
      }
    },
    [accessToken, logout]
  );

  useEffect(() => {
    const first = window.setTimeout(() => void request(), 0);
    const timer = window.setInterval(() => void request(), POLL_INTERVAL_MS);
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [request]);

  const lastMessageId = messages?.at(-1)?.message_id;
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [lastMessageId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;
    setSending(true);
    const sent = await request(content);
    if (sent) setDraft("");
    setSending(false);
  }

  return (
    <section ref={panelRef} aria-label="팀 채팅" className="flex flex-col rounded-2xl border border-border bg-card text-card-foreground">
      <header className="flex items-center justify-between border-b border-border px-4 py-2">
        <h2 className="flex items-center gap-2 text-sm font-bold">
          <MessagesSquare className="size-4" aria-hidden="true" />팀 채팅
        </h2>
        <Button variant="ghost" size="icon" aria-label="팀 채팅 닫기" onClick={onClose}>
          <X aria-hidden="true" />
        </Button>
      </header>

      <ul ref={listRef} aria-live="polite" className="flex h-72 flex-col gap-3 overflow-y-auto p-4">
        {messages?.length === 0 && (
          <li className="m-auto text-sm text-muted-foreground">아직 대화가 없습니다. 첫 메시지를 남겨 보세요.</li>
        )}
        {messages?.map((message) => (
          <li key={message.message_id} className={cn("flex max-w-[75%] flex-col gap-1", message.is_mine && "items-end self-end")}>
            <span className="text-xs text-muted-foreground">
              {message.member_name} ·{" "}
              {new Date(message.created_at).toLocaleString("ko-KR", {
                month: "numeric",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })}
            </span>
            <p
              className={cn(
                "w-fit rounded-2xl px-3 py-2 text-sm break-words whitespace-pre-wrap [overflow-wrap:anywhere]",
                message.is_mine ? "bg-emerald-700 text-white" : "bg-muted"
              )}
            >
              {message.content}
            </p>
          </li>
        ))}
      </ul>

      {error && (
        <p role="alert" className="px-4 pb-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <form onSubmit={(event) => void handleSubmit(event)} className="flex gap-2 border-t border-border p-3">
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={500}
          placeholder="메시지를 입력하세요"
          aria-label="메시지"
        />
        <Button type="submit" disabled={sending || !draft.trim()}>
          보내기
        </Button>
      </form>
    </section>
  );
}
