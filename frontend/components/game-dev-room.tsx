"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import { CalendarClock, ChevronDown, CircleCheck, Link2, Pin, Play, TriangleAlert, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  createMockReports,
  formatReportDate,
  getLatestRun,
  type DevReport,
  type ReportReference,
  type ReportStatus,
} from "@/lib/game-dev-report";
import { cn } from "@/lib/utils";

const REPORT_ROUTINE_URL = "https://claude.ai/code/routines/trig_01HggVKcEPhoXDHiRPpjdLjF";

const REPORT_DETAILS = [
  { label: "실행", value: "매일 아침 7시 (한국 시간)" },
  { label: "범위", value: "전날 저녁 6시부터 아침 7시까지의 커밋, PR, 이슈" },
  { label: "내용", value: "되는 것 · 안 되는 것 · 다음 할 일 · 근거" },
  { label: "받는 곳", value: "관리자 메일" },
];

const STATUS: Record<ReportStatus, { label: string; run_label: string; className: string }> = {
  success: { label: "정상", run_label: "정상 완료", className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" },
  failed: { label: "실패", run_label: "실패", className: "bg-destructive/15 text-destructive" },
  unchanged: { label: "변경 없음", run_label: "변경 없음", className: "bg-muted text-muted-foreground" },
};

const REFERENCE_LABELS: Record<ReportReference["kind"], string> = { commit: "커밋", pull_request: "PR", issue: "이슈" };

const RECENT_DAYS = 7;

const CARD = "rounded-xl border border-border bg-card text-card-foreground";

function ReportSection({
  title,
  icon: Icon,
  icon_color,
  empty_text,
  is_empty,
  children,
}: {
  title: string;
  icon: LucideIcon;
  icon_color: string;
  empty_text: string;
  is_empty: boolean;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-border bg-background/50 p-4">
      <h3 className="flex items-center gap-2 text-base font-semibold">
        <Icon className={cn("size-4.5 shrink-0", icon_color)} aria-hidden="true" />
        {title}
      </h3>
      {is_empty ? <p className="text-sm text-muted-foreground">{empty_text}</p> : <ul className="flex flex-col gap-2 text-sm">{children}</ul>}
    </section>
  );
}

/** 되는 것 · 안 되는 것 · 다음 할 일 · 근거. */
function ReportSections({ report }: { report: DevReport }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <ReportSection title="되는 것" icon={CircleCheck} icon_color="text-emerald-600 dark:text-emerald-400" empty_text="완료된 작업이 없어요." is_empty={report.done.length === 0}>
        {report.done.map((item) => (
          <li key={item} className="ml-4 list-disc marker:text-muted-foreground">
            {item}
          </li>
        ))}
      </ReportSection>
      <ReportSection title="안 되는 것" icon={TriangleAlert} icon_color="text-amber-600 dark:text-amber-400" empty_text="막힌 일이 없어요." is_empty={report.blocked.length === 0}>
        {report.blocked.map((item) => (
          <li key={item} className="ml-4 list-disc marker:text-muted-foreground">
            {item}
          </li>
        ))}
      </ReportSection>
      <ReportSection title="다음 할 일" icon={Pin} icon_color="text-rose-600 dark:text-rose-400" empty_text="이어서 할 일이 없어요." is_empty={report.next_tasks.length === 0}>
        {report.next_tasks.map((item) => (
          <li key={item}>
            <label className="flex cursor-pointer items-start gap-2 has-data-checked:text-muted-foreground has-data-checked:line-through">
              <Checkbox className="mt-0.5" />
              {item}
            </label>
          </li>
        ))}
      </ReportSection>
      <ReportSection title="근거" icon={Link2} icon_color="text-sky-600 dark:text-sky-400" empty_text="참고한 자료가 없어요." is_empty={report.references.length === 0}>
        {report.references.map(({ kind, label, title, url }) => (
          <li key={`${kind}-${label}`} className="flex items-baseline gap-2">
            <span className="w-8 shrink-0 text-xs text-muted-foreground">{REFERENCE_LABELS[kind]}</span>
            <code className="shrink-0 text-sky-700 dark:text-sky-300">{label}</code>
            {url ? (
              <a href={url} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">
                {title}
              </a>
            ) : (
              <span>{title}</span>
            )}
          </li>
        ))}
      </ReportSection>
    </div>
  );
}

function ScheduleDialog() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="lg" />}>
        <CalendarClock aria-hidden="true" />
        스케줄 설정
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>자동 보고 스케줄</DialogTitle>
          <DialogDescription>시간과 내용은 Claude 예약 작업 화면에서 바꿀 수 있어요.</DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          {REPORT_DETAILS.map(({ label, value }) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <a href={REPORT_ROUTINE_URL} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "outline" }), "w-fit")}>
          예약 작업 열기
        </a>
      </DialogContent>
    </Dialog>
  );
}

function HistoryRow({ report, open, onToggle }: { report: DevReport; open: boolean; onToggle: () => void }) {
  const status = STATUS[report.status];
  const panelId = `report-${report.report_date}`;
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-left text-sm outline-none hover:bg-muted/50 focus-visible:bg-muted/50 md:flex-nowrap"
      >
        <span className="w-28 shrink-0 tabular-nums">{formatReportDate(report.report_date)}</span>
        <span className="w-18 shrink-0">
          <Badge className={status.className}>{status.label}</Badge>
        </span>
        <span className="order-last w-full min-w-0 md:order-none md:w-auto md:flex-1 md:truncate">{report.summary}</span>
        <span className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">
          커밋 {report.commit_count} · PR {report.pull_request_count}
        </span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open && (
        <div id={panelId} className="flex flex-col gap-3 px-5 pt-1 pb-5">
          <p className="text-sm text-muted-foreground">{report.comment}</p>
          <ReportSections report={report} />
        </div>
      )}
    </li>
  );
}

/** 여울이 맡은 방. 매일 아침 쌓이는 개발 보고를 보여준다. 보고 자체는 Claude 예약 작업이 실행하고 메일로 보낸다. */
export function GameDevRoom() {
  const [run] = useState(() => getLatestRun(new Date()));
  const [{ latest, history }] = useState(() => createMockReports(run.report_date));
  const [openDate, setOpenDate] = useState<string | null>(null);
  const [showsAll, setShowsAll] = useState(false);
  const visibleHistory = showsAll ? history : history.slice(0, RECENT_DAYS);

  return (
    <section className="flex flex-col gap-6 break-keep">
      {/* 여울이가 제목 왼쪽 위에 앉는다. 크기와 겹침을 글자 크기(em)에 맞춘다. */}
      <header className="pt-2 text-6xl md:text-7xl">
        <Image
          src="/assets/yeoul-dev.png"
          alt="노트북으로 개발하는 여울이"
          width={364}
          height={240}
          priority
          className="relative z-10 -mb-[0.09em] h-auto w-[2.1em]"
        />
        <h1 className="leading-none font-bold tracking-tight">게임개발실</h1>
      </header>

      <div className={cn(CARD, "flex flex-wrap items-center justify-between gap-4 p-5")}>
        <div className="flex flex-col gap-2.5">
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span>
              <span className="text-muted-foreground">마지막 보고:</span> {run.is_today ? "오늘" : "어제"} 오전 7:00 ({STATUS[latest.status].run_label})
            </span>
            <span>
              <span className="text-muted-foreground">다음 보고:</span> {run.is_today ? "내일" : "오늘"} 오전 7:00
            </span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary">커밋 {latest.commit_count}</Badge>
            <Badge variant="secondary">PR {latest.pull_request_count}</Badge>
            <Badge variant="secondary">이슈 {latest.issue_count}</Badge>
            <Badge variant="outline" className="text-muted-foreground">
              예시 데이터
            </Badge>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {/* 수동 실행 API가 없어서 실제로 실행할 수 있는 예약 작업 화면을 연다. */}
          <a
            href={REPORT_ROUTINE_URL}
            target="_blank"
            rel="noreferrer"
            title="Claude 예약 작업 화면에서 바로 실행할 수 있어요"
            className={buttonVariants({ size: "lg" })}
          >
            <Play aria-hidden="true" />
            지금 바로 보고 받기
          </a>
          <ScheduleDialog />
        </div>
      </div>

      <article className={cn(CARD, "flex flex-col gap-5 p-5 shadow-lg md:p-6")}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-2xl font-bold">{run.is_today ? "오늘의" : "어제의"} 개발 보고</h2>
          <time dateTime={latest.report_date} className="text-sm text-muted-foreground">
            {formatReportDate(latest.report_date)}
          </time>
        </div>
        <p className="rounded-lg bg-orange-500/10 px-4 py-3 text-base text-pretty">
          <strong className="mr-2 font-semibold text-orange-700 dark:text-orange-300">여울</strong>
          {latest.comment}
        </p>
        <ReportSections report={latest} />
      </article>

      <section className={cn(CARD, "overflow-hidden")}>
        <div className="flex items-center justify-between gap-2 px-5 py-4">
          <h2 className="text-lg font-bold">날짜별 실행 기록</h2>
          <Button variant="ghost" size="sm" onClick={() => setShowsAll(!showsAll)}>
            {showsAll ? `최근 ${RECENT_DAYS}일만 보기` : `최근 ${history.length}일 보기`}
          </Button>
        </div>
        <ul className="divide-y divide-border border-t border-border">
          {visibleHistory.map((report) => (
            <HistoryRow
              key={report.report_date}
              report={report}
              open={openDate === report.report_date}
              onToggle={() => setOpenDate(openDate === report.report_date ? null : report.report_date)}
            />
          ))}
        </ul>
      </section>
    </section>
  );
}
