import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SAJU_TAGS = ["라이프", "운세 분석"];

export function SajuManager() {
  return (
    <section className="flex flex-col gap-6">
      {/* 곰이 아래 카드 위에 서고 제목이 그 앞에 겹친다. 크기와 겹침을 글자 크기(em)에 맞춘다. */}
      <header className="-mb-6 flex items-end text-6xl md:text-7xl">
        <Image
          src="/assets/bear-saju.png"
          alt="사주 카드를 든 곰"
          width={208}
          height={189}
          priority
          className="-ml-[0.5em] h-auto w-[2.26em] shrink-0"
        />
        <h1 className="relative mb-[0.27em] -ml-[0.5em] leading-none font-bold tracking-tight whitespace-nowrap">사주 관리</h1>
      </header>

      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 text-card-foreground">
        <h2 className="text-xl font-bold">사주 풀이</h2>
        <div className="flex flex-wrap gap-2">
          {SAJU_TAGS.map((tag) => (
            <Badge key={tag} variant="secondary">
              {tag}
            </Badge>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          생년월일시를 바탕으로 사주팔자를 풀이하고 성향과 흐름을 쉽게 확인할 수 있습니다.
        </p>
        <Link href="/saju" className={cn(buttonVariants(), "w-fit")}>
          사주 풀이 페이지 열기
        </Link>
      </div>

      <p className="rounded-xl border border-border p-6 text-sm text-muted-foreground">
        아직 사주 풀이 기록이 없습니다.
      </p>
    </section>
  );
}
