"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent, type PointerEvent } from "react";
import { FileDown, MessagesSquare, Paperclip, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CharacterPortrait, type CharacterKey } from "@/components/workplace-characters";
import { ROLE_LABELS, type RoleKey } from "@/components/workplace-offices";
import { buildApiUrl } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

type ChatFile = { file_name: string; file_size: number };

type ChatMessage = {
  message_id: number;
  member_name: string;
  character: CharacterKey | null;
  role: RoleKey | null;
  content: string;
  file: ChatFile | null;
  created_at: string;
  is_mine: boolean;
};

type ChatResponse = { messages: ChatMessage[] };

const POLL_INTERVAL_MS = 3_000;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)}KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

// 대화 목록의 높이(px).
const LIST_HEIGHT = { min: 120, initial: 288, max: 800, step: 40 };

/** 채팅창 위쪽 손잡이. 위아래로 끌거나 화살표 키를 눌러 높이를 바꾼다. */
function ResizeHandle({ height, onResize }: { height: number; onResize: (height: number) => void }) {
  const dragRef = useRef<{ clientY: number; height: number } | null>(null);

  const resize = (next: number) => onResize(Math.round(Math.min(Math.max(next, LIST_HEIGHT.min), LIST_HEIGHT.max)));

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { clientY: event.clientY, height };
  }
  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (dragRef.current) resize(dragRef.current.height + dragRef.current.clientY - event.clientY);
  }
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    resize(height + (event.key === "ArrowUp" ? LIST_HEIGHT.step : -LIST_HEIGHT.step));
  }
  const endDrag = () => {
    dragRef.current = null;
  };

  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      aria-label="팀 채팅 높이 조절"
      aria-valuenow={height}
      aria-valuemin={LIST_HEIGHT.min}
      aria-valuemax={LIST_HEIGHT.max}
      tabIndex={0}
      title="위아래로 끌어서 높이 조절"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={handleKeyDown}
      className="group flex h-4 cursor-ns-resize touch-none items-center justify-center rounded-t-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="h-1 w-12 rounded-full bg-muted-foreground/40 group-hover:bg-muted-foreground" />
    </div>
  );
}

/** 메시지에 붙은 파일. 누르면 내려받는다. */
function FileButton({ file, onDownload }: { file: ChatFile; onDownload: (fileName: string) => void }) {
  return (
    <button
      type="button"
      title={file.file_name}
      aria-label={`${file.file_name} 내려받기`}
      onClick={() => onDownload(file.file_name)}
      className="flex max-w-full items-center gap-2 rounded-2xl border border-border bg-background px-3 py-2 text-left text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <FileDown className="size-5 shrink-0 text-emerald-500" aria-hidden="true" />
      <span className="truncate">{file.file_name}</span>
      <span className="shrink-0 text-xs text-muted-foreground">{formatFileSize(file.file_size)}</span>
    </button>
  );
}

/** 회의실에 앉은 사람이 여는 팀 채팅. 열려 있는 동안 3초마다 새 메시지를 받아온다. */
export function WorkplaceChat({ onClose }: { onClose: () => void }) {
  const accessToken = useAppStore((state) => state.accessToken);
  const logout = useAppStore((state) => state.logout);
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [listHeight, setListHeight] = useState(LIST_HEIGHT.initial);
  const lastRequestRef = useRef(0);
  const panelRef = useRef<HTMLElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const bottomRef = useRef<number | null>(null);

  const request = useCallback(
    async (content?: string, attachment?: File | null) => {
      const requestId = ++lastRequestRef.current;
      const headers: Record<string, string> = { Authorization: `Bearer ${accessToken ?? ""}` };
      let body: BodyInit | undefined;
      if (attachment) {
        // Content-Type은 브라우저가 구분 문자열과 함께 넣는다.
        body = new FormData();
        body.append("content", content ?? "");
        body.append("file", attachment);
      } else if (content !== undefined) {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify({ content });
      }
      try {
        const response = await fetch(buildApiUrl(attachment ? "/workplace/chat/file" : "/workplace/chat"), {
          method: content === undefined ? "GET" : "POST",
          headers,
          body,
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

  // 높이가 바뀌어도 채팅창 아래쪽 끝은 화면의 같은 곳에 둔다. 그래야 위쪽 손잡이가 마우스를 따라간다.
  function handleResize(height: number) {
    bottomRef.current = panelRef.current?.getBoundingClientRect().bottom ?? null;
    setListHeight(height);
  }
  useLayoutEffect(() => {
    if (bottomRef.current === null || !panelRef.current) return;
    window.scrollBy({ top: panelRef.current.getBoundingClientRect().bottom - bottomRef.current, behavior: "instant" });
    bottomRef.current = null;
  }, [listHeight]);

  const lastMessageId = messages?.at(-1)?.message_id;
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [lastMessageId, listHeight]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if ((!content && !file) || sending) return;
    setSending(true);
    const sent = await request(content, file);
    if (sent) {
      setDraft("");
      setFile(null);
    }
    setSending(false);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];
    event.target.value = ""; // 같은 파일을 다시 골라도 알아차리게 한다.
    if (!chosen) return;
    if (chosen.size === 0 || chosen.size > MAX_FILE_BYTES) {
      setFileError(chosen.size === 0 ? "빈 파일은 보낼 수 없습니다." : "파일은 10MB 이하만 보낼 수 있습니다.");
      return;
    }
    setFileError(null);
    setFile(chosen);
  }

  /** 로그인 정보가 있어야 받을 수 있어서 링크 대신 직접 받아 저장한다. */
  async function downloadFile(messageId: number, fileName: string) {
    setFileError(null);
    try {
      const response = await fetch(buildApiUrl(`/workplace/chat/${messageId}/file`), {
        headers: { Authorization: `Bearer ${accessToken ?? ""}` },
      });
      if (response.status === 401) {
        logout();
        return;
      }
      if (!response.ok) {
        const result: { detail?: unknown } = await response.json();
        setFileError(typeof result.detail === "string" ? result.detail : "파일을 불러오지 못했습니다.");
        return;
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
    } catch {
      setFileError("백엔드 서버에 연결할 수 없습니다.");
    }
  }

  return (
    <section ref={panelRef} aria-label="팀 채팅" className="flex flex-col self-start rounded-2xl border border-border bg-card text-card-foreground">
      <ResizeHandle height={listHeight} onResize={handleResize} />
      <header className="flex items-center justify-between border-b border-border px-4 pb-2">
        <h2 className="flex items-center gap-2 text-sm font-bold">
          <MessagesSquare className="size-4" aria-hidden="true" />팀 채팅
        </h2>
        <Button variant="ghost" size="icon" aria-label="팀 채팅 닫기" onClick={onClose}>
          <X aria-hidden="true" />
        </Button>
      </header>

      <ul ref={listRef} aria-live="polite" style={{ height: listHeight }} className="flex flex-col gap-3 overflow-y-auto p-4">
        {messages?.length === 0 && (
          <li className="m-auto text-sm text-muted-foreground">아직 대화가 없습니다. 첫 메시지를 남겨 보세요.</li>
        )}
        {messages?.map((message) => (
          <li key={message.message_id} className={cn("flex max-w-[85%] gap-2", message.is_mine && "flex-row-reverse self-end")}>
            {message.character && (
              <CharacterPortrait character={message.character} className="size-12 shrink-0 rounded-xl bg-muted/60 p-0.5" />
            )}
            <div className={cn("flex min-w-0 flex-col gap-1", message.is_mine && "items-end")}>
              <span className="text-xs text-muted-foreground">
                {message.member_name}
                {message.role && ` · ${ROLE_LABELS[message.role]}`} ·{" "}
                {new Date(message.created_at).toLocaleString("ko-KR", {
                  month: "numeric",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
              {message.content && (
                <p
                  className={cn(
                    "w-fit rounded-2xl px-3 py-2 text-sm break-words whitespace-pre-wrap [overflow-wrap:anywhere]",
                    message.is_mine ? "bg-emerald-700 text-white" : "bg-muted"
                  )}
                >
                  {message.content}
                </p>
              )}
              {message.file && (
                <FileButton file={message.file} onDownload={(fileName) => void downloadFile(message.message_id, fileName)} />
              )}
            </div>
          </li>
        ))}
      </ul>

      {(fileError ?? error) && (
        <p role="alert" className="px-4 pb-2 text-sm text-destructive">
          {fileError ?? error}
        </p>
      )}
      {file && (
        <div className="flex items-center gap-2 border-t border-border px-4 pt-2 text-sm">
          <Paperclip className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="truncate">{file.name}</span>
          <span className="shrink-0 text-xs text-muted-foreground">{formatFileSize(file.size)}</span>
          <Button variant="ghost" size="icon" aria-label="첨부 취소" disabled={sending} onClick={() => setFile(null)}>
            <X aria-hidden="true" />
          </Button>
        </div>
      )}
      <form onSubmit={(event) => void handleSubmit(event)} className={cn("flex gap-2 p-3", !file && "border-t border-border")}>
        <input ref={fileInputRef} type="file" hidden aria-label="첨부할 파일" onChange={handleFileChange} />
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="파일 첨부"
          title="파일 첨부 (10MB 이하)"
          disabled={sending}
          onClick={() => fileInputRef.current?.click()}
        >
          <Plus aria-hidden="true" />
        </Button>
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={500}
          placeholder="메시지를 입력하세요"
          aria-label="메시지"
        />
        <Button type="submit" disabled={sending || (!draft.trim() && !file)}>
          {sending && file ? "올리는 중" : "보내기"}
        </Button>
      </form>
    </section>
  );
}
