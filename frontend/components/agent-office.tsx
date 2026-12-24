"use client";

import { useEffect, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import Link from "next/link";
import { Armchair } from "lucide-react";
import { OfficeAnimal, type AnimalKey } from "@/components/office-characters";
import { OrchestratorPanel } from "@/components/orchestrator-panel";
import { buttonVariants } from "@/components/ui/button";
import { buildApiUrl } from "@/lib/api";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";

type StatusKey = "working" | "meeting" | "reviewing" | "break";
type RoleIconKey = "mail" | "saju" | "dev";

export type AgentMember = {
  agent_id: string;
  name: string;
  animal: AnimalKey;
  role: string;
  status: StatusKey;
  status_label: string;
  seat: number;
  workspace: AgentWorkspace | null;
  role_icon: RoleIconKey | null;
};

type AgentWorkspace = {
  label: string;
  path: string;
};

type OfficeResponse = {
  office_name: string;
  agents: AgentMember[];
};

const STATUS_COLORS: Record<StatusKey, { fill: string; badge: string }> = {
  working: { fill: "#34d399", badge: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300" },
  meeting: { fill: "#38bdf8", badge: "bg-sky-500/15 text-sky-600 dark:text-sky-300" },
  reviewing: { fill: "#fbbf24", badge: "bg-amber-500/15 text-amber-600 dark:text-amber-300" },
  break: { fill: "#f472b6", badge: "bg-pink-500/15 text-pink-600 dark:text-pink-300" },
};

const ANIMAL_LABELS: Record<AnimalKey, string> = {
  squirrel: "다람쥐",
  bear: "곰",
  rabbit: "토끼",
  cat: "고양이",
  fox: "여우",
  penguin: "펭귄",
  owl: "부엉이",
};

// 첫 번째 자리는 뒷줄 가운데(팀장석). 뒷줄 3석 → 앞줄 4석 순서로 앉는다.
const SEATS = [
  { x: 600, y: 360 },
  { x: 330, y: 360 },
  { x: 870, y: 360 },
  { x: 190, y: 590 },
  { x: 460, y: 590 },
  { x: 740, y: 590 },
  { x: 1010, y: 590 },
];

// 누른 캐릭터가 일어나는 높이.
const STAND_HEIGHT = 24;

const SNOW = [
  [18, 22], [52, 60], [90, 30], [130, 75], [160, 40], [35, 110], [75, 135], [120, 120],
  [150, 150], [25, 150], [100, 90], [170, 100], [60, 15], [140, 15],
];

const EMPTY_ROLE = "역할 미정";
// 요청을 받아 담당자를 찾아 주는 도토리.
const ORCHESTRATOR_ID = "agent_01";

const LIGHT_COLORS = ["#fca5a5", "#fde68a", "#86efac", "#93c5fd", "#f9a8d4"];

function useOffice() {
  const accessToken = useAppStore((state) => state.accessToken);
  const [data, setData] = useState<OfficeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(buildApiUrl("/admin/agents"), {
      headers: { Authorization: `Bearer ${accessToken ?? ""}` },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return (await response.json()) as OfficeResponse;
      })
      .then((body) => {
        if (!cancelled) setData(body);
      })
      .catch(() => {
        if (!cancelled) setError("사무실 구성원을 불러오지 못했습니다. 백엔드 서버를 확인해 주세요.");
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  return { data, error };
}

/** 누른 캐릭터가 자리에서 살짝 일어나고, 다른 캐릭터를 누르면 다시 앉는다. */
function Rising({ standing, children }: { standing: boolean; children: ReactNode }) {
  return (
    <g
      className="transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none"
      style={{ transform: `translateY(${standing ? -STAND_HEIGHT : 0}px)` }}
    >
      {children}
    </g>
  );
}

function Workstation({
  agent,
  x,
  y,
  selected,
  standing,
  onSelect,
}: {
  agent: AgentMember;
  x: number;
  y: number;
  selected: boolean;
  standing: boolean;
  onSelect: () => void;
}) {
  function handleKeyDown(event: KeyboardEvent<SVGGElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect();
    }
  }

  return (
    <g
      transform={`translate(${x} ${y})`}
      role="button"
      tabIndex={0}
      aria-label={`${agent.name} · ${agent.role || EMPTY_ROLE} · ${agent.status_label}`}
      aria-pressed={selected}
      onClick={onSelect}
      onKeyDown={handleKeyDown}
      className="cursor-pointer outline-none"
    >
      {selected && (
        <ellipse cx={0} cy={78} rx={140} ry={22} fill="#fde68a" opacity={0.35} />
      )}

      {/* 의자 등받이 */}
      <rect x={-46} y={-128} width={92} height={112} rx={24} fill="#ecd3a6" stroke="#8b6b4a" strokeWidth={2} />
      <rect x={-41} y={-123} width={82} height={102} rx={20} fill="#f2dcb4" opacity={0.7} />

      <Rising standing={standing}>
        <OfficeAnimal animal={agent.animal} />
      </Rising>

      {/* 책상 */}
      <path d="M-108,-8 L108,-8 L118,14 L-118,14 Z" fill="#d9a263" />
      <path d="M-108,-8 L108,-8 L109,-5 L-109,-5 Z" fill="#e8b97e" />
      <rect x={-118} y={14} width={236} height={58} rx={3} fill="#b07a42" />
      <rect x={-118} y={14} width={236} height={4} fill="#8a5a2c" opacity={0.4} />
      {[-104, 34].map((panel_x) => (
        <rect key={panel_x} x={panel_x} y={24} width={70} height={38} rx={3} fill="#a87139" stroke="#8a5a2c" strokeWidth={2} />
      ))}

      {/* 서류 더미와 커피가 든 머그컵 */}
      <rect x={-97} y={-13} width={44} height={5} rx={1.5} fill="#9a5a34" stroke="#6f3d22" />
      <rect x={-96} y={-20} width={41} height={7} rx={1.5} fill="#fbf8f1" stroke="#cbc2b0" />
      <rect x={-94} y={-27} width={41} height={7} rx={1.5} fill="#ffffff" stroke="#cbc2b0" />
      <path d="M77,-26 Q88,-24 84,-16 Q82,-12 77,-13" fill="none" stroke="#d9d2c5" strokeWidth={3.5} />
      <path d="M59,-29 H78 V-11 Q78,-7 74,-7 H63 Q59,-7 59,-11 Z" fill="#fbf8f1" stroke="#c9c0b0" />
      <ellipse cx={68.5} cy={-29} rx={9.5} ry={3} fill="#fbf8f1" stroke="#c9c0b0" />
      <ellipse cx={68.5} cy={-28.6} rx={7.2} ry={2} fill="#6b3f24" />

      {/* 노트북 뒷면 */}
      <rect x={-36} y={-51} width={72} height={45} rx={4.5} fill="#d3dbe7" stroke="#74829a" strokeWidth={2} />
      <path d="M33,-49 Q30,-18 -20,-8 H31 Q34,-8 34,-11 V-48 Z" fill="#b4c1d2" opacity={0.75} />
      <path d="M-31,-48.5 H30" stroke="#ffffff" strokeWidth={1.6} strokeLinecap="round" opacity={0.7} />
      <circle cx={0} cy={-28} r={5} fill="#a5b1c3" />
      <path d="M-41,-8 H41 Q41,-2 36,-2 H-36 Q-41,-2 -41,-8 Z" fill="#a3b0c4" stroke="#74829a" strokeWidth={1.5} strokeLinejoin="round" />

      {/* 명패 */}
      <rect x={-34} y={34} width={68} height={22} rx={4} fill="#fff7e6" stroke="#94612f" />
      <text x={0} y={50} textAnchor="middle" fontSize={14} fontWeight={700} fill="#5b3a1c">
        {agent.name}
      </text>

      {agent.role_icon && <RoleIcon icon={agent.role_icon} />}
    </g>
  );
}

/** 말풍선은 모든 책상을 그린 뒤 맨 위층에 따로 그려서 다른 책상에 가리지 않게 한다. */
function StatusBubble({
  agent,
  x,
  y,
  selected,
  standing,
}: {
  agent: AgentMember;
  x: number;
  y: number;
  selected: boolean;
  standing: boolean;
}) {
  const status = STATUS_COLORS[agent.status];
  return (
    <g transform={`translate(${x} ${y - 150})`} pointerEvents="none" aria-hidden="true">
      <Rising standing={standing}>
        <rect
          x={-50}
          y={-16}
          width={100}
          height={30}
          rx={15}
          fill="#ffffff"
          stroke={selected ? "#f59e0b" : "#e5e7eb"}
          strokeWidth={selected ? 3 : 1.5}
        />
        <path d="M-6,14 L0,22 L6,14 Z" fill="#ffffff" />
        <circle cx={-34} cy={-1} r={5} fill={status.fill} className={agent.status === "working" ? "animate-pulse" : undefined} />
        <text x={6} y={4} textAnchor="middle" fontSize={14} fontWeight={700} fill="#374151">
          {agent.status_label}
        </text>
      </Rising>
    </g>
  );
}

/** 책상 위에 놓는 역할 아이콘. */
function RoleIcon({ icon }: { icon: RoleIconKey }) {
  switch (icon) {
    case "mail":
      return (
        <g transform="translate(-76 -42) rotate(-8) scale(1.25)">
          <rect x={-22} y={-15} width={44} height={30} rx={3} fill="#ffffff" stroke="#c0504d" strokeWidth={2} />
          <path d="M-21,14 L-4,1 M21,14 L4,1 M-22,-13 L0,4 L22,-13" fill="none" stroke="#c0504d" strokeWidth={2} strokeLinejoin="round" />
          <circle cx={0} cy={4} r={5} fill="#e11d48" />
        </g>
      );
    case "saju":
      return (
        <g transform="translate(-76 -44) rotate(-8) scale(1.25)">
          <rect x={-15} y={-19} width={30} height={38} rx={3} fill="#312e81" stroke="#fbbf24" strokeWidth={2} />
          <path d="M0,-10 L8.7,5 L-8.7,5 Z M0,10 L-8.7,-5 L8.7,-5 Z" fill="none" stroke="#fbbf24" strokeWidth={2} strokeLinejoin="round" />
        </g>
      );
    case "dev":
      return (
        <g transform="translate(-76 -42) rotate(-8) scale(1.25)">
          <rect x={-23} y={-16} width={46} height={32} rx={4} fill="#1e293b" stroke="#38bdf8" strokeWidth={2} />
          <path d="M-8,-7 L-15,0 L-8,7 M8,-7 L15,0 L8,7" fill="none" stroke="#7dd3fc" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M3,-9 L-3,9" stroke="#fbbf24" strokeWidth={3} strokeLinecap="round" />
        </g>
      );
  }
}

function OfficeBackground() {
  const windows = [40, 500, 900];
  return (
    <>
      <defs>
        <linearGradient id="office-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1d2b4f" />
          <stop offset="100%" stopColor="#3b4f7a" />
        </linearGradient>
        <pattern id="office-wallpaper" width="28" height="28" patternUnits="userSpaceOnUse">
          <rect width="28" height="28" fill="#6b4a35" />
          <rect width="14" height="28" fill="#734f39" />
        </pattern>
        <pattern id="office-planks" width="160" height="40" patternUnits="userSpaceOnUse">
          <rect width="160" height="40" fill="#9a6a45" />
          <line x1="0" y1="39" x2="160" y2="39" stroke="#7f5535" strokeWidth="2" />
          <line x1="110" y1="0" x2="110" y2="40" stroke="#7f5535" strokeWidth="2" />
        </pattern>
      </defs>

      {/* 벽과 바닥 */}
      <rect x={0} y={0} width={1200} height={290} fill="url(#office-wallpaper)" />
      <rect x={0} y={290} width={1200} height={430} fill="url(#office-planks)" />
      <rect x={0} y={280} width={1200} height={14} fill="#3e2a1e" />

      {/* 전구 줄 */}
      <path d="M0,14 Q300,40 600,14 Q900,40 1200,14" fill="none" stroke="#2d1f16" strokeWidth={2} />
      {Array.from({ length: 16 }, (_, index) => {
        const t = (index + 0.5) / 16;
        const lx = t * 1200;
        const local = (t % 0.5) * 2;
        const ly = 14 + 52 * local * (1 - local);
        return (
          <circle key={index} cx={lx} cy={ly + 6} r={5} fill={LIGHT_COLORS[index % LIGHT_COLORS.length]} />
        );
      })}

      {/* 창문: 눈 내리는 밤 */}
      {windows.map((wx) => (
        <g key={wx} transform={`translate(${wx} 50)`}>
          <rect x={-8} y={-8} width={196} height={186} rx={6} fill="#4a3324" />
          <rect x={0} y={0} width={180} height={170} fill="url(#office-sky)" />
          {SNOW.map(([sx, sy]) => (
            <circle key={`${sx}-${sy}`} cx={sx} cy={sy} r={2.2} fill="#ffffff" opacity={0.85} />
          ))}
          <path d="M0,150 Q45,138 90,148 Q135,138 180,150 L180,170 L0,170 Z" fill="#eef2f7" />
          <rect x={86} y={0} width={8} height={170} fill="#4a3324" />
          <rect x={0} y={80} width={180} height={8} fill="#4a3324" />
          <rect x={-14} y={172} width={208} height={12} rx={3} fill="#5b3f2c" />
        </g>
      ))}

      {/* 책장 */}
      <g transform="translate(300 70)">
        <rect x={0} y={0} width={150} height={220} rx={4} fill="#7a5238" />
        {[0, 1, 2].map((row) => (
          <g key={row} transform={`translate(10 ${12 + row * 70})`}>
            <rect x={0} y={0} width={130} height={58} fill="#5a3b28" />
            {[0, 1, 2, 3, 4, 5].map((book) => (
              <rect
                key={book}
                x={6 + book * 20}
                y={10 + ((book + row) % 3) * 4}
                width={14}
                height={48 - ((book + row) % 3) * 4}
                rx={2}
                fill={["#c0504d", "#4f81bd", "#9bbb59", "#f2c14e", "#8064a2", "#e8a87c"][(book + row) % 6]}
              />
            ))}
          </g>
        ))}
      </g>

      {/* 시계 */}
      <g transform="translate(760 80)">
        <circle r={30} fill="#f5ecd9" stroke="#5b3f2c" strokeWidth={5} />
        <path d="M0,0 L0,-18 M0,0 L13,6" stroke="#3a2a20" strokeWidth={3} strokeLinecap="round" />
      </g>

      {/* 프린터 선반 */}
      <g transform="translate(720 170)">
        <rect x={0} y={60} width={150} height={60} rx={4} fill="#ab7234" />
        <rect x={10} y={70} width={130} height={41} fill="#8b5a2a" />
        <rect x={17} y={106} width={44} height={5} rx={1} fill="#7c5f74" />
        <rect x={19} y={101} width={39} height={5} rx={1} fill="#e3c98a" />
        <rect x={19} y={95} width={40} height={5} rx={1} fill="#d9d0a4" />
        <rect x={19} y={89} width={39} height={6} rx={1} fill="#dc8a68" />
        <rect x={20} y={20} width={101} height={42} rx={6} fill="#e4e6ec" stroke="#aeb4c0" strokeWidth={1.5} />
        <rect x={34} y={10} width={72} height={12} rx={2} fill="#fbfbfd" stroke="#aeb4c0" strokeWidth={1.5} />
        <rect x={39} y={40} width={62} height={10} rx={3} fill="#55606e" />
        <path d="M45,46 H95 L101,64 H39 Z" fill="#ffffff" stroke="#aeb4c0" />
        <path d="M50,50 H90 M49,54 H91 M47,58 H93" stroke="#9aa1ad" strokeWidth={1.2} />
      </g>

      {/* 트리 */}
      <g transform="translate(1140 110)">
        <rect x={-10} y={172} width={20} height={24} fill="#6b4a35" />
        <path d="M0,84 L-64,175 Q0,184 64,175 Z" fill="#23523a" />
        <path d="M0,40 L-55,130 Q0,140 55,130 Z" fill="#2a6143" />
        <path d="M0,-2 L-44,80 Q0,90 44,80 Z" fill="#33714e" />
        <path d="M0,-2 L44,80 Q24,86 10,86 Z M12,87 Q28,86 42,110 L55,130 Q34,136 18,137 Z M16,138 Q34,137 46,150 L64,175 Q40,180 20,181 Z" fill="#173d2b" opacity={0.35} />
        <path d="M0,-15 L4,-4 L15,-4 L6,3 L9,14 L0,7 L-9,14 L-6,3 L-15,-4 L-4,-4 Z" fill="#fde047" stroke="#e0a91f" strokeLinejoin="round" />
        {[[-14, 60], [18, 100], [-26, 140], [24, 155], [0, 120], [-6, 80]].map(([ox, oy]) => (
          <g key={`${ox}-${oy}`}>
            <circle cx={ox} cy={oy} r={5} fill={oy === 155 ? "#fbbf24" : "#ef4444"} />
            <circle cx={ox - 1.6} cy={oy - 1.6} r={1.4} fill="#ffffff" opacity={0.7} />
          </g>
        ))}
      </g>

      {/* 러그 */}
      <ellipse cx={600} cy={500} rx={420} ry={120} fill="#8e3b35" />
      <ellipse cx={600} cy={500} rx={392} ry={100} fill="none" stroke="#d4b25c" strokeWidth={4} strokeDasharray="14 10" />
      <ellipse cx={600} cy={500} rx={300} ry={70} fill="none" stroke="#6f2c28" strokeWidth={6} />

      {/* 화분 */}
      {[60, 1150].map((px) => (
        <g key={px} transform={`translate(${px} 640)`}>
          <circle cx={-20} cy={-28} r={24} fill="#4c8f4c" />
          <circle cx={20} cy={-30} r={25} fill="#58a457" />
          <circle cx={0} cy={-56} r={24} fill="#69b566" />
          <circle cx={-7} cy={-64} r={9} fill="#ffffff" opacity={0.12} />
          <path d="M-23,-8 L23,-8 L17,40 L-17,40 Z" fill="#c4683b" />
          <path d="M8,-8 L23,-8 L17,40 L6,40 Z" fill="#a85430" opacity={0.6} />
          <rect x={-27} y={-14} width={54} height={11} rx={3} fill="#d47a49" />
        </g>
      ))}
    </>
  );
}

export function AgentOffice() {
  const { data, error } = useOffice();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (error) {
    return <p className="rounded-lg border border-destructive/40 p-4 text-sm text-destructive">{error}</p>;
  }
  if (!data) {
    return <p className="p-4 text-sm text-muted-foreground">사무실 문을 여는 중…</p>;
  }

  // 책상 번호가 사무실 자리 수를 벗어나는 구성원은 그리지 않는다.
  const agents = data.agents.filter((agent) => agent.seat >= 0 && agent.seat < SEATS.length);
  // 그림은 뒷줄부터 앞줄 순서(책상 번호 순)로 그려야 앞줄이 뒷줄을 자연스럽게 가린다.
  const drawOrder = [...agents].sort((first, second) => first.seat - second.seat);
  const selected = agents.find((agent) => agent.agent_id === selectedId) ?? agents[0];

  return (
    <section className="flex w-full flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold tracking-widest text-muted-foreground">MULTI-AGENT OFFICE</p>
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{data.office_name}</h1>
        </div>
        <div className="ml-auto flex flex-col items-end gap-2">
          {/* 이름 있는 창으로 열어야 새 창에 로그인 정보(sessionStorage)가 이어지고, 다시 눌러도 같은 창을 쓴다. */}
          <Link
            href="/workplace"
            target="workplace"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
          >
            <Armchair aria-hidden="true" />
            작업장 이동
          </Link>
          <p className="text-sm text-muted-foreground">구성원 {agents.length}명 · 캐릭터를 누르면 자세히 볼 수 있습니다</p>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="overflow-hidden rounded-2xl border border-border bg-[#3e2a1e] shadow-lg">
          <svg viewBox="0 0 1200 720" className="block h-auto w-full" role="group" aria-label={`${data.office_name} 사무실`}>
            <OfficeBackground />
            {drawOrder.map((agent) => (
              <Workstation
                key={agent.agent_id}
                agent={agent}
                x={SEATS[agent.seat].x}
                y={SEATS[agent.seat].y}
                selected={agent.agent_id === selected?.agent_id}
                standing={agent.agent_id === selectedId}
                onSelect={() => setSelectedId(agent.agent_id)}
              />
            ))}
            {drawOrder.map((agent) => (
              <StatusBubble
                key={agent.agent_id}
                agent={agent}
                x={SEATS[agent.seat].x}
                y={SEATS[agent.seat].y}
                selected={agent.agent_id === selected?.agent_id}
                standing={agent.agent_id === selectedId}
              />
            ))}
          </svg>
        </div>

        {selected && (
          <aside className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 text-card-foreground">
            <div>
              <p className="text-xs text-muted-foreground">
                {ANIMAL_LABELS[selected.animal]} · {selected.agent_id}
              </p>
              <h2 className="text-2xl font-bold">{selected.name}</h2>
            </div>
            <span className={cn("w-fit rounded-full px-3 py-1 text-xs font-semibold", STATUS_COLORS[selected.status].badge)}>
              {selected.status_label}
            </span>
            <div className="flex flex-col gap-3">
              <div>
                <p className="text-xs text-muted-foreground">담당 역할</p>
                <p className="mt-1 text-base font-semibold">
                  {selected.role || <span className="font-normal text-muted-foreground">아직 없습니다.</span>}
                </p>
              </div>
              {selected.workspace && (
                <Link href={selected.workspace.path} className={cn(buttonVariants(), "w-fit")}>
                  {selected.workspace.label}
                </Link>
              )}
              {selected.agent_id === ORCHESTRATOR_ID && <OrchestratorPanel />}
            </div>
          </aside>
        )}
      </div>

      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {agents.map((agent) => (
          <li key={agent.agent_id}>
            <button
              type="button"
              onClick={() => setSelectedId(agent.agent_id)}
              className={cn(
                "flex w-full flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors hover:bg-muted",
                agent.agent_id === selected?.agent_id ? "border-amber-400 bg-amber-400/10" : "border-border"
              )}
            >
              <span className="flex items-center gap-2 text-sm font-bold">
                <span className="size-2 rounded-full" style={{ backgroundColor: STATUS_COLORS[agent.status].fill }} />
                {agent.name}
              </span>
              <span className="text-xs text-muted-foreground">{agent.role || EMPTY_ROLE}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
