"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Grip } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";

function ChartTrendIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6 shrink-0"
      aria-hidden="true"
    >
      <path d="M3 3v15a3 3 0 0 0 3 3h15" />
      <path d="M7.5 18v-6M11.5 18v-8M15.5 18v-5.5M19.5 18v-8.5" />
      <path d="M7.5 9.5 11.5 5.5 15.5 8.5 20.5 3.5" />
    </svg>
  );
}

const LAUNCHER_PAGES = [
  {
    name: "피처 추출",
    href: "/feature-extraction",
    icon: <ChartTrendIcon />,
  },
  {
    name: "사주",
    href: "/saju",
    icon: (
      <Image
        src="/assets/saju-icon.png"
        alt=""
        width={28}
        height={28}
        className="size-7 object-contain dark:brightness-0 dark:invert"
      />
    ),
  },
] as const;

export function AppLauncher() {
  const [open, setOpen] = useState(false);

  const itemClassName =
    "flex w-full flex-col items-center gap-1.5 rounded-xl px-2 py-3 text-xs font-medium text-foreground transition-colors hover:bg-muted";
  const iconClassName =
    "flex size-10 items-center justify-center rounded-full bg-muted text-foreground";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="페이지 런처"
            className="size-11 border-border bg-background text-foreground hover:bg-muted data-popup-open:bg-muted"
          />
        }
      >
        <Grip className="size-6" aria-hidden="true" />
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        aria-label="페이지 목록"
        className="w-64 rounded-2xl border border-border bg-card p-3 text-card-foreground shadow-lg"
      >
        <PopoverTitle className="px-1 text-xs font-semibold text-muted-foreground">
          페이지
        </PopoverTitle>
        <ul className="grid grid-cols-3 gap-1">
          {LAUNCHER_PAGES.map(({ name, href, icon }) => (
            <li key={href}>
              <Link
                href={href}
                onClick={() => setOpen(false)}
                className={itemClassName}
              >
                <span className={iconClassName}>{icon}</span>
                <span>{name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
