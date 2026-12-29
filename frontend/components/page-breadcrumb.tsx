"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";

// 주소 한 칸마다 화면에 보일 이름. 새 페이지를 만들면 여기에 이름을 추가한다.
const SEGMENT_LABELS: Record<string, string> = {
  admin: "관리자",
  mail: "메일 관리",
  "crime-cctv": "범죄·CCTV 사각지대 분석",
  "feature-extraction": "피처 추출",
  "game-dev": "게임개발실",
  login: "로그인",
  saju: "사주 풀이",
  titanic: "타이타닉 생존 분석",
  survivors: "생존자",
  "test-data": "테스트 데이터",
  "train-data": "학습 데이터",
  workplace: "작업장",
};

// 같은 주소 칸이라도 위치에 따라 이름이 다른 페이지는 전체 주소로 이름을 정한다.
const PATH_LABELS: Record<string, string> = {
  "/admin/saju": "사주 관리",
};

/** 홈을 뺀 모든 페이지 위에 "홈 > 관리자 > 메일 관리" 같은 경로를 보여준다. */
export function PageBreadcrumb() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return null;

  const crumbs = [
    { href: "/", label: "홈" },
    ...segments.map((segment, index) => {
      const href = `/${segments.slice(0, index + 1).join("/")}`;
      return {
        href,
        label: PATH_LABELS[href] ?? SEGMENT_LABELS[segment] ?? decodeURIComponent(segment),
      };
    }),
  ];

  return (
    <nav aria-label="현재 위치" className="px-6 pt-4 text-xs text-muted-foreground">
      <ol className="flex w-fit flex-wrap items-center gap-1 dark:-mx-2.5 dark:-my-1 dark:rounded-full dark:bg-background/85 dark:px-2.5 dark:py-1">
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          return (
            <li key={crumb.href} className="flex items-center gap-1">
              {index > 0 && <ChevronRight className="size-3" aria-hidden="true" />}
              {isLast ? (
                <Link href={crumb.href} aria-current="page" className="font-semibold text-foreground hover:underline">
                  {crumb.label}
                </Link>
              ) : (
                <Link href={crumb.href} className="transition-colors hover:text-foreground hover:underline">
                  {crumb.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
