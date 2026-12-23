"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Building2, GraduationCap } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ChairButton, CharacterFigure, OfficeDesk, type CharacterKey } from "@/components/workplace-characters";
import {
  Building,
  EmptyRoom,
  MEETING_SEATS,
  MeetingRoom,
  SEATED_SCALE,
  SideDoor,
} from "@/components/workplace-commons";
import { WorkplaceChat } from "@/components/workplace-chat";
import { getLobbySpot, isPantry, Lobby, type LobbyKey } from "@/components/workplace-lobby";
import { getRugColors, PersonalOffice, type RoleKey } from "@/components/workplace-offices";
import { buildApiUrl } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

type Point = { x: number; y: number };
type LocationKey = "office" | "meeting" | LobbyKey;
type PresenceKey = "online" | "offline" | "meeting" | "away";

type WorkplaceMember = {
  member_id: string;
  member_name: string;
  character: CharacterKey;
  role: RoleKey;
  room_name: string;
  room: number;
  presence: PresenceKey;
  location: LocationKey;
};

// 배치도 위아래에 있는 것(상단 메뉴, 경로, 제목 줄, 색 안내)의 높이. 이만큼 빼면 스크롤 없이 한 화면에 들어온다.
const AROUND_PLAN_HEIGHT = "13.25rem";

type WorkplaceResponse = {
  workplace_name: string;
  my_member_id: string;
  members: WorkplaceMember[];
};

type WorkplaceError = { message: string; forbidden: boolean };

const PRESENCE: Record<PresenceKey, { label: string; color: string }> = {
  online: { label: "접속", color: "#10a874" },
  offline: { label: "미접속", color: "#9299a1" },
  meeting: { label: "회의 중", color: "#2f73e8" },
  away: { label: "자리 비움", color: "#e8a11c" },
};
const PRESENCE_ORDER: PresenceKey[] = ["online", "offline", "meeting", "away"];

// 건물 평면도. 한가운데 회의실이 양옆 프로젝트실 네 곳, 위쪽 빈 방과 벽을 맞대고 문으로만 이어진다.
const PLAN = { width: 1460, height: 914 };
const ROOM_SCALE = 1.45;
const LOBBY = { x: 14, y: 736, scale: 1.3 };
const MEETING = { x: 530, y: 193, scale: 400 / 306 };

// 방 번호 순서: 왼쪽 위, 오른쪽 위, 왼쪽 아래, 오른쪽 아래. 인테리어와 의자 색은 방 주인의 것이라 역할을 바꿔도 그대로다.
// door_y는 회의실로 난 문의 위쪽 끝이다.
const ROOMS = [
  { x: 14, y: 28, door_x: 530, door_y: 298, meeting_side: "right", interior: "DEV" },
  { x: 930, y: 28, door_x: 930, door_y: 298, meeting_side: "left", interior: "DBA" },
  { x: 14, y: 380, door_x: 530, door_y: 616, meeting_side: "right", interior: "AA" },
  { x: 930, y: 380, door_x: 930, door_y: 616, meeting_side: "left", interior: "FE" },
] as const;

const HEARTBEAT_INTERVAL_MS = 10_000;

/** 10초마다 접속 신호를 보내면서 모두의 상태를 받아온다. */
function useWorkplace() {
  const accessToken = useAppStore((state) => state.accessToken);
  const logout = useAppStore((state) => state.logout);
  const [data, setData] = useState<WorkplaceResponse | null>(null);
  const [error, setError] = useState<WorkplaceError | null>(null);
  const lastRequestRef = useRef(0);
  const savingRef = useRef(false);

  const send = useCallback(
    async (path: string, body: { is_away: boolean } | { location: LocationKey } | { role: RoleKey }) => {
      const requestId = ++lastRequestRef.current;
      try {
        const response = await fetch(buildApiUrl(path), {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken ?? ""}` },
          body: JSON.stringify(body),
        });
        const result: WorkplaceResponse & { detail?: string } = await response.json();
        // 늦게 도착한 옛 응답이 새 상태를 덮어쓰지 않게 한다.
        if (requestId !== lastRequestRef.current) return;
        if (response.status === 401) {
          // 로그인이 만료되면 로그인 화면으로 돌아간다.
          logout();
        } else if (response.ok) {
          setData(result);
          setError(null);
        } else {
          setError({ message: result.detail ?? "작업장을 불러오지 못했습니다.", forbidden: response.status === 403 });
        }
      } catch {
        if (requestId === lastRequestRef.current) {
          setError({ message: "백엔드 서버에 연결할 수 없습니다.", forbidden: false });
        }
      }
    },
    [accessToken, logout]
  );

  useEffect(() => {
    function sendHeartbeat() {
      if (!savingRef.current) void send("/workplace/heartbeat", { is_away: document.hidden });
    }

    sendHeartbeat();
    const timer = window.setInterval(sendHeartbeat, HEARTBEAT_INTERVAL_MS);
    document.addEventListener("visibilitychange", sendHeartbeat);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", sendHeartbeat);
    };
  }, [send]);

  // 자리나 역할을 저장하는 동안에는 접속 신호와 다른 저장을 보내지 않아서 옛 상태가 되돌아오지 않는다.
  const save = useCallback(
    async (path: string, body: { location: LocationKey } | { role: RoleKey }) => {
      if (savingRef.current) return;
      savingRef.current = true;
      await send(path, body);
      savingRef.current = false;
    },
    [send]
  );
  const moveTo = useCallback((location: LocationKey) => save("/workplace/location", { location }), [save]);
  const changeRole = useCallback((role: RoleKey) => save("/workplace/role", { role }), [save]);

  return { data, error, moveTo, changeRole };
}

type Step = Point & { scale: number };

/** 회의실 의자와 로비 자리에 있는 캐릭터의 크기. */
const GUEST_SCALE = SEATED_SCALE * MEETING.scale;
// 회의실에서 로비로 나가는 유리문과 그 앞 로비 바닥.
const LOBBY_DOOR: Step = { x: 730, y: 706, scale: GUEST_SCALE };
const LOBBY_HALL: Step = { x: 730, y: 822, scale: GUEST_SCALE };

const isLobby = (location: LocationKey): location is LobbyKey => location !== "office" && location !== "meeting";

/** 자기 책상 옆 → 방 문 → 회의실 안쪽. */
function getPathFromOffice(roomIndex: number): Step[] {
  const room = ROOMS[roomIndex];
  const direction = room.meeting_side === "right" ? 1 : -1;
  const officeScale = 0.64 * ROOM_SCALE;
  const doorFloor = room.door_y + 48;

  return [
    { x: room.x + (178 + direction * 98) * ROOM_SCALE, y: room.y + 200 * ROOM_SCALE, scale: officeScale },
    { x: room.door_x, y: doorFloor, scale: (officeScale + GUEST_SCALE) / 2 },
    { x: room.door_x + direction * 60, y: doorFloor, scale: GUEST_SCALE },
  ];
}

function getMeetingSeat(roomIndex: number): Step {
  const seat = MEETING_SEATS[roomIndex];
  return { x: MEETING.x + seat.x * MEETING.scale, y: MEETING.y + seat.y * MEETING.scale, scale: GUEST_SCALE };
}

/** 사무실이나 회의실 의자에서 로비 바닥까지. 원형 테이블을 가로지르지 않고 양옆으로 돌아간다. */
function getPathToHall(roomIndex: number, from: "office" | "meeting"): Step[] {
  const side: Step = { x: roomIndex % 2 === 0 ? 575 : 885, y: 655, scale: GUEST_SCALE };
  const start = from === "office" ? getPathFromOffice(roomIndex) : [getMeetingSeat(roomIndex)];
  // 위쪽 의자에서는 테이블 옆으로 먼저 비켜선다.
  const aside = from === "meeting" && roomIndex === 0 ? getPathFromOffice(roomIndex).slice(-1) : [];
  // 아래쪽 의자는 유리문 바로 앞이라 돌아갈 필요가 없다.
  const around = from === "meeting" && roomIndex === 3 ? [] : [side];
  return [...start, ...aside, ...around, LOBBY_DOOR, LOBBY_HALL];
}

function getLobbyStep(location: LobbyKey, order: number): Step {
  const spot = getLobbySpot(location, order);
  return { x: LOBBY.x + spot.x * LOBBY.scale, y: LOBBY.y + spot.y * LOBBY.scale, scale: GUEST_SCALE };
}

/** getOrder는 그 자리의 같은 기구 앞에서 몇 번째로 서는지 알려준다. */
function getPath(roomIndex: number, from: LocationKey, to: LocationKey, getOrder: (location: LobbyKey) => number): Step[] {
  if (isLobby(from)) {
    if (isLobby(to)) {
      const steps = [getLobbyStep(from, getOrder(from)), getLobbyStep(to, getOrder(to))];
      // 로비 안에서 옮길 때는 탁자 앞쪽으로 돌아간다.
      const front = steps.map((step) => ({ ...step, y: LOBBY_HALL.y + 58 }));
      return [steps[0], ...front, steps[1]];
    }
    return getPath(roomIndex, to, from, getOrder).reverse();
  }
  if (isLobby(to)) return [...getPathToHall(roomIndex, from), getLobbyStep(to, getOrder(to))];
  const path = [...getPathFromOffice(roomIndex), getMeetingSeat(roomIndex)];
  return from === "office" ? path : path.reverse();
}

const WALK_SPEED = 260;
const MAX_WALK_MS = 3_600;

/** 사무실, 회의실, 로비 사이를 걸어가는 캐릭터. 도착하면 onArrive를 부른다. */
function WalkingMember({
  member,
  path,
  onArrive,
}: {
  member: WorkplaceMember;
  path: Step[];
  onArrive: (memberId: string, location: LocationKey) => void;
}) {
  const { member_id, location } = member;
  const pathRef = useRef<SVGGElement>(null);
  const bounceRef = useRef<SVGGElement>(null);
  // 걷는 도중에 다른 사람이 움직여도 처음 정한 길을 끝까지 간다.
  const [steps] = useState(path);
  const toTransform = (step: Step) => `translate(${step.x}px, ${step.y}px) scale(${step.scale})`;

  useEffect(() => {
    if (!pathRef.current || !bounceRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onArrive(member_id, location);
      return;
    }

    const distances = steps.map((step, index) =>
      index === 0 ? 0 : Math.hypot(step.x - steps[index - 1].x, step.y - steps[index - 1].y)
    );
    const total = distances.reduce((sum, distance) => sum + distance, 0);
    let walked = 0;
    const walk = pathRef.current.animate(
      steps.map((step, index) => {
        walked += distances[index];
        return { transform: toTransform(step), offset: Math.min(walked / total, 1) };
      }),
      { duration: Math.min((total / WALK_SPEED) * 1000, MAX_WALK_MS), fill: "forwards" }
    );
    const bounce = bounceRef.current.animate(
      [
        { transform: "translate(0px, 0px) rotate(-3deg)" },
        { transform: "translate(0px, -9px) rotate(0deg)" },
        { transform: "translate(0px, 0px) rotate(3deg)" },
      ],
      { duration: 230, iterations: Infinity, direction: "alternate" }
    );
    walk.onfinish = () => onArrive(member_id, location);
    return () => {
      walk.onfinish = null;
      walk.cancel();
      bounce.cancel();
    };
  }, [steps, member_id, location, onArrive]);

  return (
    <g ref={pathRef} style={{ transform: toTransform(steps[0]) }} pointerEvents="none">
      <ellipse cx={0} cy={2} rx={44} ry={9} fill="#3a2417" opacity={0.28} />
      <g ref={bounceRef}>
        <CharacterFigure character={member.character} walking />
      </g>
    </g>
  );
}

const ROLES: RoleKey[] = ["DEV", "DBA", "AA", "FE"];

/** 내 명패 아래에 뜨는 역할 고르기. 바깥을 누르거나 Esc를 누르면 닫힌다. */
function RoleMenu({ current, onChoose, onClose }: { current: RoleKey; onChoose: (role: RoleKey) => void; onClose: () => void }) {
  const menuRef = useRef<SVGGElement>(null);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) onClose();
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <g ref={menuRef} transform="translate(178 214)" role="group" aria-label="역할 고르기">
      <path d="M12,-15 L18,-21 L24,-15 Z" fill="#fffaf0" />
      <rect x={-86} y={-15.5} width={172} height={31} rx={10} fill="#fffaf0" stroke="#7c523a" strokeWidth={1.2} />
      {ROLES.map((role, index) => {
        const selected = role === current;
        return (
          <ChairButton key={role} label={selected ? `${role} (지금 역할)` : `${role} 역할로 바꾸기`} onSelect={() => onChoose(role)}>
            <rect
              x={-81 + index * 41}
              y={-10.5}
              width={39}
              height={21}
              rx={8}
              fill={selected ? "#304137" : "#f1e2c6"}
              className={selected ? undefined : "hover:fill-[#e3cda4]"}
            />
            <text
              x={-61.5 + index * 41}
              y={4.6}
              textAnchor="middle"
              fontSize={13}
              fontWeight={700}
              fill={selected ? "#fff4d6" : "#3f2a18"}
              pointerEvents="none"
            >
              {role}
            </text>
          </ChairButton>
        );
      })}
    </g>
  );
}

function MemberRoom({
  member,
  at_desk,
  onSelectChair,
  onChangeRole,
}: {
  member: WorkplaceMember;
  at_desk: boolean;
  onSelectChair?: () => void;
  /** 내 방에만 있다. */
  onChangeRole?: (role: RoleKey) => void;
}) {
  const room = ROOMS[member.room];
  const [choosingRole, setChoosingRole] = useState(false);
  const closeRoleMenu = useCallback(() => setChoosingRole(false), []);
  const presence = PRESENCE[member.presence];

  return (
    <g transform={`translate(${room.x} ${room.y}) scale(${ROOM_SCALE})`} role="group" aria-label={member.room_name}>
      <rect y={234} width={356} height={9} fill="#ad7656" />
      <rect width={356} height={234} fill="#fff1d4" />
      <PersonalOffice role={room.interior} />

      <g transform="translate(178 154) scale(0.64)">
        <OfficeDesk
          character={at_desk ? member.character : undefined}
          dimmed={member.presence === "offline"}
          nameplate={member}
          onSelectChair={onSelectChair}
          onSelectRole={onChangeRole && (() => setChoosingRole(true))}
        />
      </g>

      {/* 접속 상태를 나타내는 색 동그라미 */}
      <circle cx={178} cy={35} r={5.5} fill={presence.color} stroke="#ffffff" strokeWidth={2} role="img" aria-label={presence.label} />

      {onChangeRole && choosingRole && (
        <RoleMenu
          current={member.role}
          onClose={closeRoleMenu}
          onChoose={(role) => {
            closeRoleMenu();
            if (role !== member.role) onChangeRole(role);
          }}
        />
      )}
    </g>
  );
}

function WorkplaceScene({
  members,
  my_member_id,
  onMove,
  onChangeRole,
  onOpenChat,
}: {
  members: WorkplaceMember[];
  my_member_id: string;
  onMove: (location: LocationKey) => void;
  onChangeRole: (role: RoleKey) => void;
  onOpenChat: () => void;
}) {
  // 화면에서 캐릭터가 실제로 도착해 있는 곳. 서버의 location과 다르면 걸어가는 중이다.
  const [arrived, setArrived] = useState<Record<string, LocationKey>>(() =>
    Object.fromEntries(members.map((member) => [member.member_id, member.location]))
  );
  const handleArrive = useCallback((memberId: string, location: LocationKey) => {
    setArrived((current) => ({ ...current, [memberId]: location }));
  }, []);

  // 접속이 끊긴 사람은 걸어서 돌아오지 않고 바로 자기 사무실에 표시한다.
  const disconnected = members.find((member) => member.presence === "offline" && arrived[member.member_id] !== "office");
  if (disconnected) {
    setArrived({ ...arrived, [disconnected.member_id]: "office" });
  }

  // 내 캐릭터가 탕비실에서 동작을 마쳤는지. 동작 중에 다시 눌러도 처음부터 되풀이하지 않게 한다.
  const restedRef = useRef(false);
  const [replayCount, setReplayCount] = useState(0);
  const handleRest = useCallback(
    (memberId: string) => {
      if (memberId === my_member_id) restedRef.current = true;
    },
    [my_member_id]
  );

  const isAt = (member: WorkplaceMember, location: LocationKey) =>
    member.location === location && arrived[member.member_id] === location;
  const walkers = members.filter((member) => arrived[member.member_id] !== member.location);
  // 누른 자리로 내 캐릭터가 간다. 이미 거기 있거나 걸어가는 중이면 아무 일도 하지 않는다.
  const me = members.find((member) => member.member_id === my_member_id);
  const goTo = (location: LocationKey) => () => {
    if (!me || !isAt(me, me.location)) return;
    if (me.location !== location) {
      restedRef.current = false;
      onMove(location);
    } else if (isLobby(location) && isPantry(location) && restedRef.current) {
      // 서 있는 기구를 다시 누르면 한 번 더 마시거나 먹는다.
      restedRef.current = false;
      setReplayCount((count) => count + 1);
    }
  };
  const getChairHandler = (member: WorkplaceMember, location: LocationKey) =>
    member.member_id === my_member_id ? goTo(location) : undefined;
  // 다른 사람이 앉았거나 앉으러 가는 소파 자리는 누를 수 없다. 탕비실 기구는 함께 쓴다.
  const getLobbyHandler = (location: LobbyKey) => {
    const taken = members.some((member) => member.member_id !== my_member_id && member.location === location);
    return taken && !isPantry(location) ? undefined : goTo(location);
  };
  // 같은 탕비실 기구 앞에서는 방 번호 순서대로 옆으로 늘어선다.
  const getOrder = (member: WorkplaceMember, location: LobbyKey) =>
    members.filter((other) => other.location === location && other.room < member.room).length;
  const guests = members.flatMap((member) =>
    isLobby(member.location) && isAt(member, member.location)
      ? [
          {
            member_id: member.member_id,
            member_name: member.member_name,
            character: member.character,
            order: getOrder(member, member.location),
            location: member.location,
            presence_color: PRESENCE[member.presence].color,
          },
        ]
      : []
  );
  const seats = [...members]
    .sort((first, second) => first.room - second.room)
    .map((member) => ({
      member_id: member.member_id,
      member_name: member.member_name,
      character: member.character,
      color: getRugColors(ROOMS[member.room].interior).fill,
      presence_color: PRESENCE[member.presence].color,
      seated: isAt(member, "meeting"),
      onSelect: getChairHandler(member, "meeting"),
    }));

  return (
    <svg viewBox={`0 0 ${PLAN.width} ${PLAN.height}`} className="block h-auto w-full" role="group" aria-label="1팀 작업장 배치도">
      <Building width={PLAN.width} height={PLAN.height} />
      <Lobby
        {...LOBBY}
        guests={guests}
        getHandler={getLobbyHandler}
        onRest={handleRest}
        replay={{ member_id: my_member_id, count: replayCount }}
      />
      <EmptyRoom x={530} y={28} />
      <MeetingRoom {...MEETING} seats={seats} onOpenChat={me && isAt(me, "meeting") ? onOpenChat : undefined} />
      {members.map((member) => (
        <MemberRoom key={member.member_id} member={member} at_desk={isAt(member, "office")} onSelectChair={getChairHandler(member, "office")} onChangeRole={member.member_id === my_member_id ? onChangeRole : undefined} />
      ))}
      {members.map((member) => {
        const room = ROOMS[member.room];
        return (
          <SideDoor
            key={member.member_id}
            x={room.door_x}
            y={room.door_y}
            height={56}
            mat={getRugColors(room.interior)}
            meeting_side={room.meeting_side}
          />
        );
      })}
      {walkers.map((member) => (
        <WalkingMember key={`${member.member_id}-${member.location}`} member={member} path={getPath(member.room, arrived[member.member_id], member.location, (location) => getOrder(member, location))} onArrive={handleArrive} />
      ))}
    </svg>
  );
}

export function TeamWorkplace() {
  const isAdmin = useAppStore((state) => state.isAdmin);
  const logout = useAppStore((state) => state.logout);
  const { data, error, moveTo, changeRole } = useWorkplace();
  const [chatOpen, setChatOpen] = useState(false);

  // 한 번 불러온 뒤의 일시적인 끊김은 화면을 유지하고 아래쪽에 알린다.
  if (error && (!data || error.forbidden)) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-lg border border-destructive/40 p-4 text-sm text-destructive">
        <p role="alert">{error.message}</p>
        {error.forbidden && (
          <Button variant="outline" onClick={logout}>
            다른 계정으로 로그인
          </Button>
        )}
      </div>
    );
  }
  if (!data) {
    return <p className="p-4 text-sm text-muted-foreground">작업장 문을 여는 중…</p>;
  }

  // 배치도에 없는 방 번호는 그리지 않는다.
  const members = data.members.filter((member) => member.room in ROOMS);
  const myLocation = members.find((member) => member.member_id === data.my_member_id)?.location;
  const onlineCount = members.filter((member) => member.presence !== "offline").length;

  return (
    <section className="flex w-full flex-col gap-2">
      <header className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <GraduationCap className="size-7 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          <h1 className="text-2xl font-bold tracking-tight">{data.workplace_name}</h1>
          <span className="rounded-full bg-emerald-700/10 px-3 py-1 text-sm font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400">
            접속 {onlineCount} / {members.length}
          </span>
        </div>
        {isAdmin && (
          <Link href="/admin" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
            <Building2 aria-hidden="true" />
            관리실 이동
          </Link>
        )}
      </header>

      <div
        className="mx-auto flex w-full flex-col gap-2"
        style={{ maxWidth: `max(40rem, calc((100svh - ${AROUND_PLAN_HEIGHT}) * ${PLAN.width / PLAN.height}))` }}
      >
        <WorkplaceScene
          members={members}
          my_member_id={data.my_member_id}
          onMove={(location) => {
            setChatOpen(false);
            void moveTo(location);
          }}
          onChangeRole={(role) => void changeRole(role)}
          onOpenChat={() => setChatOpen(true)}
        />

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error.message}
          </p>
        )}

        <footer>
          <ul className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            {PRESENCE_ORDER.map((presence) => (
              <li key={presence} className="flex items-center gap-1">
                <span className="size-2 rounded-full" style={{ backgroundColor: PRESENCE[presence].color }} />
                {PRESENCE[presence].label}
              </li>
            ))}
          </ul>
        </footer>

        {/* 채팅은 회의실에 앉아 있는 동안에만 쓴다. */}
        {chatOpen && myLocation === "meeting" && <WorkplaceChat onClose={() => setChatOpen(false)} />}
      </div>
    </section>
  );
}
