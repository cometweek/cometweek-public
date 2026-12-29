import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

// href가 없으면 아직 화면이 없는 서비스라서 "준비 중"으로 보여준다.
const PERSONAS = [
  { title: "사주팔자", description: "생년월일시 기반 운세 해석", image: "/assets/persona/saju.webp", href: process.env.NEXT_PUBLIC_SAJU_URL },
  { title: "성격 유형 검사", description: "설문 기반 성격 분류", image: "/assets/persona/personality.webp" },
  { title: "AI 타로", description: "카드 추첨 및 상징 해석", image: "/assets/persona/tarot.webp" },
  { title: "AI 궁합", description: "두 사람의 유형과 관계 탐색", image: "/assets/persona/compatibility.webp" },
  { title: "꿈 해몽", description: "꿈의 내용을 자연어로 해석", image: "/assets/persona/dream.webp" },
  { title: "수비학", description: "생년월일 기반 숫자 계산", image: "/assets/persona/numerology.webp" },
  { title: "별자리 운세", description: "생일 기반 서양 별자리 해석", image: "/assets/persona/zodiac.webp" },
  { title: "직업 유형 검사", description: "흥미와 관심사 기반 유형 탐색", image: "/assets/persona/career.webp" },
  { title: "AI 성격 탐색", description: "질문과 답변을 통한 자기 탐색", image: "/assets/persona/self-discovery.webp" },
];

export default function SajuPage() {
  return (
    <main aria-labelledby="persona-title" className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 pb-12">
      <header className="flex flex-col gap-1.5">
        <h1 id="persona-title" className="text-3xl font-bold tracking-tight">
          Persona
        </h1>
        <p className="text-sm text-muted-foreground">사주팔자로 시작하는 AI 자기 탐색</p>
      </header>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PERSONAS.map(({ title, description, image, href }) => (
          <li
            key={title}
            className="relative overflow-hidden rounded-2xl bg-white text-neutral-900 ring-1 ring-foreground/10 transition-all duration-200 has-[a:hover]:-translate-y-1 has-[a:hover]:shadow-lg has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring"
          >
            <Image src={image} alt="" width={945} height={630} loading="eager" className="aspect-3/2 w-full object-cover" />
            <div className="flex flex-col gap-1.5 p-4 pb-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold">{title}</h2>
                {href ? (
                  <a
                    href={href}
                    aria-label={`${title} 시작하기`}
                    className="flex shrink-0 items-center gap-0.5 rounded-full bg-neutral-900 px-2.5 py-1 text-xs font-semibold text-white outline-none after:absolute after:inset-0"
                  >
                    시작하기
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="shrink-0 rounded-full bg-neutral-100 px-2.5 py-1 text-xs text-neutral-600">준비 중</span>
                )}
              </div>
              <p className="text-sm text-neutral-600">{description}</p>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
