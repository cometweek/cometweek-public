import { CodeXml } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const REPORT_ROUTINE_URL = "https://claude.ai/code/routines/trig_01HggVKcEPhoXDHiRPpjdLjF";

const REPORT_DETAILS = [
  { label: "실행", value: "매일 아침 7시 (한국 시간)" },
  { label: "범위", value: "전날 저녁 6시부터 아침 7시까지의 커밋, PR, 이슈" },
  { label: "내용", value: "되는 것 · 안 되는 것 · 다음 할 일 · 근거" },
  { label: "받는 곳", value: "관리자 메일" },
];

/** 여울이 맡은 방. 보고 자체는 Claude 예약 작업이 실행하고 메일로 보낸다. */
export function GameDevRoom() {
  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center gap-4 pt-8">
        <CodeXml className="size-16 shrink-0 md:size-18" aria-hidden="true" />
        <h1 className="text-6xl leading-none font-bold tracking-tight md:text-7xl">게임개발실</h1>
      </header>

      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 text-card-foreground">
        <h2 className="text-xl font-bold">지난밤 개발 보고</h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          {REPORT_DETAILS.map(({ label, value }) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <a href={REPORT_ROUTINE_URL} target="_blank" rel="noreferrer" className={cn(buttonVariants(), "w-fit")}>
          실행 기록 보기
        </a>
      </div>
    </section>
  );
}
