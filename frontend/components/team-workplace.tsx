"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Building2, GraduationCap, LogOut } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  ChairButton,
  CharacterFigure,
  LyingFigure,
  OfficeDesk,
  type CharacterAct,
  type CharacterKey,
} from "@/components/workplace-characters";
import { WorkplaceCharacterPicker } from "@/components/workplace-character-picker";
import { WorkplaceChat } from "@/components/workplace-chat";
import {
  Building,
  EXILE_LYING_Y,
  EXILE_SPOTS,
  ExileRoom,
  isOnExileMat,
  LoungeChair,
  MeetingRoom,
  NameTag,
  SEATED_SCALE,
  SideDoor,
} from "@/components/workplace-commons";
import {
  CharacterHandle,
  EmoteBubble,
  EmoteMenu,
  InteractionMenu,
  SpeechBubble,
  TussleEffect,
  useDismiss,
} from "@/components/workplace-interactions";
import { isPantry, Lobby, type LobbyKey } from "@/components/workplace-lobby";
import { getRugColors, PersonalOffice, ROLE_LABELS, type RoleKey } from "@/components/workplace-offices";
import {
  getGuestSeat,
  getHostSeat,
  getPath,
  getStep,
  GUEST_SCALE,
  isLobby,
  isSamePlace,
  LOBBY,
  MEETING,
  PLAN,
  ROOM_SCALE,
  ROOMS,
  type EmoteKey,
  type InteractionKey,
  type LocationKey,
  type Place,
  type Step,
  type WorkplaceMember,
} from "@/components/workplace-paths";
import { Input } from "@/components/ui/input";
import { buildApiUrl } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

type Point = { x: number; y: number };
type PresenceKey = WorkplaceMember["presence"];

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

// 감정과 상호작용이 곧바로 보이도록 자주 보내고, 가려진 창은 천천히 보낸다.
const HEARTBEAT_INTERVAL_MS = 5_000;
const HIDDEN_HEARTBEAT_INTERVAL_MS = 15_000;
// 창을 닫을 때도 "가려짐" 신호가 먼저 온다. 잠깐 기다렸다 보내야 나갔다는 신호를 덮어쓰지 않는다.
const HIDDEN_DELAY_MS = 1_000;

/** 나갔다고 알린다. 창이 닫히는 중에도 보내지도록 keepalive를 쓴다. 실패해도 서버가 90초 뒤에 미접속으로 바꾼다. */
async function sendLeave(accessToken: string | null, isLogout: boolean) {
  if (!accessToken) return;
  try {
    await fetch(buildApiUrl("/workplace/leave"), {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ is_logout: isLogout }),
    });
  } catch {
    // 이미 나가는 중이라 보여줄 화면이 없다.
  }
}

type SaveBody =
  | Place
  | { role: RoleKey }
  | { character: CharacterKey }
  | { agent_name: string }
  | { emote: EmoteKey }
  | { interaction: InteractionKey; target_member_id: string; interaction_text: string | null }
  | { target_member_id: string };

/** 주기적으로 접속 신호를 보내면서 모두의 상태를 받아온다. */
function useWorkplace() {
  const accessToken = useAppStore((state) => state.accessToken);
  const logout = useAppStore((state) => state.logout);
  const [data, setData] = useState<WorkplaceResponse | null>(null);
  const [error, setError] = useState<WorkplaceError | null>(null);
  const lastRequestRef = useRef(0);
  // 저장은 누른 순서대로 하나씩 보낸다.
  const savingCountRef = useRef(0);
  const lastSaveRef = useRef(Promise.resolve());
  const lastHeartbeatAtRef = useRef(0);

  const send = useCallback(
    async (path: string, body: { is_away: boolean } | SaveBody, requestId: number) => {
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
    let lastHeartbeat = Promise.resolve();
    let hiddenTimer = 0;

    function sendHeartbeat() {
      if (savingCountRef.current > 0) return;
      lastHeartbeatAtRef.current = Date.now();
      lastHeartbeat = send("/workplace/heartbeat", { is_away: document.hidden }, ++lastRequestRef.current);
    }
    function handleTimer() {
      // 타이머가 조금 일찍 울려도 건너뛰지 않게 여유를 둔다.
      if (!document.hidden || Date.now() - lastHeartbeatAtRef.current >= HIDDEN_HEARTBEAT_INTERVAL_MS - 500) sendHeartbeat();
    }
    function handleVisibilityChange() {
      window.clearTimeout(hiddenTimer);
      if (document.hidden) hiddenTimer = window.setTimeout(sendHeartbeat, HIDDEN_DELAY_MS);
      else sendHeartbeat();
    }
    function handlePageHide() {
      window.clearTimeout(hiddenTimer);
      void sendLeave(accessToken, false);
    }

    sendHeartbeat();
    const timer = window.setInterval(handleTimer, HEARTBEAT_INTERVAL_MS);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(hiddenTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      // 보내던 접속 신호가 끝난 뒤에 알려야 다시 접속 중으로 바뀌지 않는다.
      const isLogout = useAppStore.getState().accessToken === null;
      void lastHeartbeat.then(() => sendLeave(accessToken, isLogout));
    };
  }, [send, accessToken]);

  // 저장하는 동안에는 접속 신호를 보내지 않고, 더 나중에 누른 것이 있으면 앞의 응답은 쓰지 않아서 옛 상태가 되돌아오지 않는다.
  const save = useCallback(
    (path: string, body: SaveBody) => {
      const requestId = ++lastRequestRef.current;
      savingCountRef.current += 1;
      lastSaveRef.current = lastSaveRef.current.then(async () => {
        await send(path, body, requestId);
        savingCountRef.current -= 1;
      });
    },
    [send]
  );
  const moveTo = useCallback(
    (place: Place) => {
      // 마우스로 옮긴 캐릭터는 놓은 자리에 바로 둔다. 저장에 실패하면 다음 접속 신호가 되돌린다.
      if (place.location === "free") {
        setData((current) =>
          current && {
            ...current,
            members: current.members.map((member) =>
              member.member_id === current.my_member_id ? { ...member, ...place } : member
            ),
          }
        );
      }
      save("/workplace/location", place);
    },
    [save]
  );
  const changeRole = useCallback((role: RoleKey) => save("/workplace/role", { role }), [save]);
  const changeCharacter = useCallback((character: CharacterKey) => save("/workplace/character", { character }), [save]);
  const changeName = useCallback((agent_name: string) => save("/workplace/agent-name", { agent_name }), [save]);
  const showEmote = useCallback((emote: EmoteKey) => save("/workplace/emote", { emote }), [save]);
  const interact = useCallback(
    (interaction: InteractionKey, target_member_id: string, interaction_text: string | null) =>
      save("/workplace/interaction", { interaction, target_member_id, interaction_text }),
    [save]
  );
  const stopInteraction = useCallback(
    (target_member_id: string) => save("/workplace/interaction/stop", { target_member_id }),
    [save]
  );

  return { data, error, moveTo, changeRole, changeCharacter, changeName, showEmote, interact, stopInteraction };
}

const WALK_SPEED = 260;
const MAX_WALK_MS = 3_600;

/** 한 자리에서 다른 자리로 걸어가는 캐릭터. 도착하면 onArrive를 부른다. */
function WalkingMember({
  member,
  path,
  onArrive,
}: {
  member: WorkplaceMember;
  path: Step[];
  onArrive: (memberId: string, place: Place) => void;
}) {
  const { member_id, location, position_x, position_y } = member;
  const pathRef = useRef<SVGGElement>(null);
  const bounceRef = useRef<SVGGElement>(null);
  // 걷는 도중에 다른 사람이 움직여도 처음 정한 길을 끝까지 간다.
  const [steps] = useState(path);
  const toTransform = (step: Step) => `translate(${step.x}px, ${step.y}px) scale(${step.scale})`;

  useEffect(() => {
    if (!pathRef.current || !bounceRef.current) return;
    const place: Place = { location, position_x, position_y };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onArrive(member_id, place);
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
        return { transform: toTransform(step), offset: Math.min(walked / Math.max(total, 1), 1) };
      }),
      { duration: Math.min((Math.max(total, 1) / WALK_SPEED) * 1000, MAX_WALK_MS), fill: "forwards" }
    );
    const bounce = bounceRef.current.animate(
      [
        { transform: "translate(0px, 0px) rotate(-3deg)" },
        { transform: "translate(0px, -9px) rotate(0deg)" },
        { transform: "translate(0px, 0px) rotate(3deg)" },
      ],
      { duration: 230, iterations: Infinity, direction: "alternate" }
    );
    walk.onfinish = () => onArrive(member_id, place);
    return () => {
      walk.onfinish = null;
      walk.cancel();
      bounce.cancel();
    };
  }, [steps, member_id, location, position_x, position_y, onArrive]);

  return (
    <g ref={pathRef} style={{ transform: toTransform(steps[0]) }} pointerEvents="none">
      <ellipse cx={0} cy={2} rx={44} ry={9} fill="#3a2417" opacity={0.28} />
      <g ref={bounceRef}>
        <CharacterFigure character={member.character} walking />
      </g>
    </g>
  );
}

const ROLES: RoleKey[] = ["AA", "DBA", "DEV", "FE"];

/** 내 명패 아래에 뜨는 역할 고르기. 바깥을 누르거나 Esc를 누르면 닫힌다. */
function RoleMenu({ current, onChoose, onClose }: { current: RoleKey; onChoose: (role: RoleKey) => void; onClose: () => void }) {
  const menuRef = useDismiss<SVGGElement>(onClose);

  return (
    <g ref={menuRef} transform="translate(178 214)" role="group" aria-label="역할 고르기">
      <path d="M36,-15 L42,-21 L48,-15 Z" fill="#fffaf0" />
      <rect x={-112} y={-15.5} width={224} height={31} rx={10} fill="#fffaf0" stroke="#7c523a" strokeWidth={1.2} />
      {ROLES.map((role, index) => {
        const selected = role === current;
        const label = ROLE_LABELS[role];
        return (
          <ChairButton key={role} label={selected ? `${label} (지금 역할)` : `${label} 역할로 바꾸기`} onSelect={() => onChoose(role)}>
            <rect
              x={-107 + index * 54}
              y={-10.5}
              width={52}
              height={21}
              rx={8}
              fill={selected ? "#304137" : "#f1e2c6"}
              className={selected ? undefined : "hover:fill-[#e3cda4]"}
            />
            <text
              x={-81 + index * 54}
              y={4.3}
              textAnchor="middle"
              fontSize={12}
              fontWeight={700}
              fill={selected ? "#fff4d6" : "#3f2a18"}
              pointerEvents="none"
            >
              {label}
            </text>
          </ChairButton>
        );
      })}
    </g>
  );
}

type Visitor = { agent_name: string; character: CharacterKey; act?: CharacterAct; presence_color: string };

/** 명패 아래에 뜨는 에이전트 이름 고치기. */
function NameEditor({ room, name, onSave, onClose }: { room: number; name: string; onSave: (name: string) => void; onClose: () => void }) {
  const formRef = useDismiss<HTMLFormElement>(onClose);
  const [value, setValue] = useState(name);
  const { x, y } = ROOMS[room];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextName = value.trim();
    if (!nextName) return;
    if (nextName !== name) onSave(nextName);
    onClose();
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      aria-label="에이전트 이름 바꾸기"
      className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 gap-1.5 rounded-lg border bg-card p-1.5 shadow-lg"
      style={{ left: `${((x + 178 * ROOM_SCALE) / PLAN.width) * 100}%`, top: `${((y + 214 * ROOM_SCALE) / PLAN.height) * 100}%` }}
    >
      <Input
        autoFocus
        aria-label="에이전트 이름"
        value={value}
        maxLength={8}
        required
        onFocus={(event) => event.target.select()}
        onChange={(event) => setValue(event.target.value)}
        className="h-8 w-32"
      />
      <Button type="submit" size="sm" className="h-8">
        저장
      </Button>
    </form>
  );
}

type TalkDraft = Point & { target_member_id: string; target_name: string; text: string };

/** 말풍선에 넣을 짧은 글 적기. */
function TalkEditor({ draft, onSave, onClose }: { draft: TalkDraft; onSave: (text: string) => void; onClose: () => void }) {
  const formRef = useDismiss<HTMLFormElement>(onClose);
  const [value, setValue] = useState(draft.text);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = value.trim();
    if (!text) return;
    onSave(text);
    onClose();
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      aria-label={`${draft.target_name}에게 말 걸기`}
      className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 gap-1.5 rounded-lg border bg-card p-1.5 shadow-lg"
      style={{
        left: `clamp(9.5rem, ${(draft.x / PLAN.width) * 100}%, calc(100% - 9.5rem))`,
        top: `${(draft.y / PLAN.height) * 100}%`,
      }}
    >
      <Input
        autoFocus
        aria-label="말풍선에 넣을 글"
        placeholder="할 말 (30자까지)"
        value={value}
        maxLength={30}
        required
        onFocus={(event) => event.target.select()}
        onChange={(event) => setValue(event.target.value)}
        className="h-8 w-56"
      />
      <Button type="submit" size="sm" className="h-8">
        말하기
      </Button>
    </form>
  );
}

function MemberRoom({
  member,
  at_desk,
  act,
  host_visitor,
  guest_visitor,
  is_mine,
  onSelectDesk,
  onSelectGuestChair,
  onEditName,
  onChangeRole,
}: {
  member: WorkplaceMember;
  at_desk: boolean;
  act?: CharacterAct;
  /** 주인이 비운 의자에 앉은 사람. */
  host_visitor?: Visitor;
  /** 보조 의자에 앉은 사람. */
  guest_visitor?: Visitor;
  is_mine: boolean;
  onSelectDesk?: () => void;
  onSelectGuestChair?: () => void;
  onEditName: () => void;
  onChangeRole: (role: RoleKey) => void;
}) {
  const room = ROOMS[member.room];
  const [choosingRole, setChoosingRole] = useState(false);
  const closeRoleMenu = useCallback(() => setChoosingRole(false), []);
  const presence = PRESENCE[member.presence];
  // 주인 자리에 손님이 앉아 있으면 미접속 주인의 흐린 모습은 그리지 않는다.
  const sitter = host_visitor ?? (at_desk ? { character: member.character, act } : undefined);

  return (
    <g transform={`translate(${room.x} ${room.y}) scale(${ROOM_SCALE})`} role="group" aria-label={member.room_name}>
      <rect y={234} width={356} height={9} fill="#ad7656" />
      <rect width={356} height={234} fill="#fff1d4" />
      <PersonalOffice role={room.interior} />

      <g transform="translate(178 154) scale(0.64)">
        <OfficeDesk
          character={sitter?.character}
          act={sitter?.act}
          dimmed={!host_visitor && member.presence === "offline"}
          nameplate={{ agent_name: member.agent_name, role: ROLE_LABELS[member.role] }}
          chair_label={is_mine ? undefined : `${member.agent_name}의 빈 의자에 앉기`}
          onSelectChair={onSelectDesk}
          onSelectName={is_mine ? onEditName : undefined}
          onSelectRole={is_mine ? () => setChoosingRole(true) : undefined}
        />
      </g>
      {host_visitor && <NameTag x={178} y={50} name={host_visitor.agent_name} presence_color={host_visitor.presence_color} />}

      {/* 보조 의자 */}
      <g transform={`translate(${room.guest_chair.x} ${room.guest_chair.y}) scale(${MEETING.scale / ROOM_SCALE})`}>
        <ChairButton label={`${member.agent_name} 방의 보조 의자에 앉기`} onSelect={onSelectGuestChair}>
          <LoungeChair x={0} y={0} color={getRugColors(room.interior).fill} side="top">
            {guest_visitor && (
              <g transform={`scale(${SEATED_SCALE})`}>
                <CharacterFigure character={guest_visitor.character} act={guest_visitor.act} />
              </g>
            )}
          </LoungeChair>
        </ChairButton>
        {guest_visitor && <NameTag x={0} y={-82} name={guest_visitor.agent_name} presence_color={guest_visitor.presence_color} />}
      </g>

      {/* 접속 상태를 나타내는 색 동그라미 */}
      <circle cx={178} cy={35} r={5.5} fill={presence.color} stroke="#ffffff" strokeWidth={2} role="img" aria-label={presence.label} />

      {is_mine && choosingRole && (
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

const EXILE = { x: 530, y: 28 };
const isOnMat = ({ x, y }: Point) => isOnExileMat({ x: x - EXILE.x, y: y - EXILE.y });

// 누운 순서대로 이름표를 두는 높이: 머리 위, 발밑, 머리 위 한 칸 더.
const LYING_NAME_YS = [-58, -4, -77];

/** 마우스로 옮겨 둔 캐릭터. 유배지 멍석 위에 내려놓으면 눕는다. */
function FreeMember({
  member,
  step,
  act,
  lifted = false,
  lying_order = 0,
}: {
  member: WorkplaceMember;
  step: Point;
  act?: CharacterAct;
  lifted?: boolean;
  /** 멍석에 누운 순서(왼쪽이 0). 옆 사람과 이름표가 겹치지 않게 자리를 달리한다. */
  lying_order?: number;
}) {
  const lying = !lifted && isOnMat(step);
  return (
    <g transform={`translate(${step.x} ${step.y})`} pointerEvents="none">
      {!lying && <ellipse cx={0} cy={2} rx={27} ry={6} fill="#3a2417" opacity={lifted ? 0.18 : 0.3} />}
      <g transform={`translate(0 ${lifted ? -8 : 0}) scale(${GUEST_SCALE})`}>
        {lying ? (
          <LyingFigure character={member.character} act={act} />
        ) : (
          <CharacterFigure character={member.character} walking act={act} />
        )}
      </g>
      <g transform={`translate(0 ${lifted ? -8 : 0}) scale(${MEETING.scale})`}>
        <NameTag x={0} y={lying ? LYING_NAME_YS[lying_order % LYING_NAME_YS.length] : -82} name={member.agent_name} presence_color={PRESENCE[member.presence].color} />
      </g>
    </g>
  );
}

const OFFICE: Place = { location: "office", position_x: null, position_y: null };
const toPlace = ({ location, position_x, position_y }: Place): Place => ({ location, position_x, position_y });

// 이 거리 안에 있으면 말을 걸거나 투닥거릴 수 있다.
const NEAR_DISTANCE = 170;

function WorkplaceScene({
  members,
  my_member_id,
  onMove,
  onEditName,
  onChangeRole,
  onEmote,
  onTalk,
  onTussle,
  onStopInteraction,
  onOpenChat,
}: {
  members: WorkplaceMember[];
  my_member_id: string;
  onMove: (place: Place) => void;
  onEditName: () => void;
  onChangeRole: (role: RoleKey) => void;
  onEmote: (emote: EmoteKey) => void;
  onTalk: (draft: TalkDraft) => void;
  onTussle: (targetMemberId: string) => void;
  onStopInteraction: (targetMemberId: string) => void;
  onOpenChat: () => void;
}) {
  // 화면에서 캐릭터가 실제로 도착해 있는 곳. 서버의 자리와 다르면 걸어가는 중이다.
  const [arrived, setArrived] = useState<Record<string, Place>>(() =>
    Object.fromEntries(members.map((member) => [member.member_id, toPlace(member)]))
  );
  const handleArrive = useCallback((memberId: string, place: Place) => {
    setArrived((current) => ({ ...current, [memberId]: place }));
  }, []);
  const [dragPoint, setDragPoint] = useState<Point | null>(null);
  const [choosingEmote, setChoosingEmote] = useState(false);
  const closeEmoteMenu = useCallback(() => setChoosingEmote(false), []);

  // 접속이 끊긴 사람은 걸어서 돌아오지 않고 바로 자기 사무실에 표시한다.
  const disconnected = members.find(
    (member) => member.presence === "offline" && arrived[member.member_id].location !== "office"
  );
  if (disconnected) {
    setArrived({ ...arrived, [disconnected.member_id]: OFFICE });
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

  const me = members.find((member) => member.member_id === my_member_id);
  const isMe = (member: WorkplaceMember) => member.member_id === my_member_id;
  const hasArrived = (member: WorkplaceMember) => isSamePlace(arrived[member.member_id], member);
  // 자리에 도착해 있고 마우스로 들고 있지 않은 사람.
  const isSettled = (member: WorkplaceMember) => hasArrived(member) && !(isMe(member) && dragPoint);
  const isAt = (member: WorkplaceMember, location: LocationKey) => member.location === location && isSettled(member);
  const walkers = members.filter((member) => !hasArrived(member));

  // 누른 자리로 내 캐릭터가 간다. 이미 거기 있거나 걸어가는 중이면 아무 일도 하지 않는다.
  const goTo = (location: LocationKey) => () => {
    if (!me || !isSettled(me)) return;
    if (me.location !== location) {
      restedRef.current = false;
      onMove({ location, position_x: null, position_y: null });
    } else if (isLobby(location) && isPantry(location) && restedRef.current) {
      // 서 있는 기구를 다시 누르면 한 번 더 마시거나 먹는다.
      restedRef.current = false;
      setReplayCount((count) => count + 1);
    }
  };
  // 유배지 멍석에서 비어 있는 자리로 간다. 자리가 정해져 있지 않으므로 마우스로 옮긴 것처럼 좌표로 저장한다.
  const goToExile = () => {
    if (!me || !isSettled(me)) return;
    const spots = EXILE_SPOTS.map((spot) => ({ x: EXILE.x + spot.x, y: EXILE.y + spot.y }));
    const isNear = (member: WorkplaceMember, spot: Point) =>
      member.location === "free" && Math.hypot((member.position_x ?? 0) - spot.x, (member.position_y ?? 0) - spot.y) < 45;
    if (spots.some((spot) => isNear(me, spot))) return;
    const spot = spots.find((candidate) => !members.some((member) => !isMe(member) && isNear(member, candidate)));
    if (spot) onMove({ location: "free", position_x: spot.x, position_y: spot.y });
  };
  // 다른 사람이 앉았거나 앉으러 가는 자리는 누를 수 없다. 탕비실 기구는 함께 쓴다.
  const getSeatHandler = (location: LocationKey) => {
    const taken = members.some((member) => !isMe(member) && member.location === location);
    return taken && !(isLobby(location) && isPantry(location)) ? undefined : goTo(location);
  };
  const getDeskHandler = (owner: WorkplaceMember) => {
    if (isMe(owner)) return goTo("office");
    const ownerIsIn = owner.presence !== "offline" && owner.location === "office";
    return ownerIsIn ? undefined : getSeatHandler(getHostSeat(owner.room));
  };
  // 같은 탕비실 기구 앞에서는 방 번호 순서대로 옆으로 늘어선다.
  const getOrder = (member: WorkplaceMember, location: LocationKey) =>
    members.filter((other) => other.location === location && other.room < member.room).length;
  const getMemberStep = (member: WorkplaceMember): Step => getStep(member, member.room, getOrder(member, member.location));
  const getDistance = (first: Step, second: Step) => Math.hypot(first.x - second.x, first.y - second.y);

  // 가까이 있는 두 사람 사이에서만 상호작용을 보여준다.
  const interactions = members.flatMap((actor) => {
    const target = members.find((member) => member.member_id === actor.interaction?.target_member_id);
    if (!actor.interaction || !target || target.presence === "offline" || !isSettled(actor) || !isSettled(target)) return [];
    const [actorStep, targetStep] = [getMemberStep(actor), getMemberStep(target)];
    if (getDistance(actorStep, targetStep) > NEAR_DISTANCE) return [];
    return [{ actor, actorStep, targetStep, ...actor.interaction }];
  });
  // 말을 걸거나 투닥거리는 사람만 움직인다. 상대는 가만히 있는다.
  const getAct = (member: WorkplaceMember): CharacterAct | undefined => {
    const found = interactions.find(({ actor }) => actor === member);
    return found && { interaction: found.interaction, direction: found.actorStep.x <= found.targetStep.x ? 1 : -1 };
  };
  const getSpeech = (member: WorkplaceMember) => interactions.find(({ actor }) => actor === member)?.interaction_text ?? [];

  // 내가 하던 상호작용은 상대가 나가거나 거리를 벗어나면 끝낸다. 걸어가는 중에는 도착할 때까지 기다린다.
  const myTarget = members.find((member) => member.member_id === me?.interaction?.target_member_id);
  const lostTargetId =
    me && myTarget && isSettled(me) && isSettled(myTarget) && !interactions.some(({ actor }) => actor === me)
      ? myTarget.member_id
      : undefined;
  useEffect(() => {
    if (lostTargetId) onStopInteraction(lostTargetId);
  }, [lostTargetId, onStopInteraction]);

  const myStep = me && isSettled(me) ? getMemberStep(me) : undefined;
  const neighbor =
    me && myStep
      ? members
          .filter((member) => !isMe(member) && member.presence !== "offline" && isSettled(member))
          .map((member) => ({ member, step: getMemberStep(member) }))
          .filter(({ step }) => getDistance(step, myStep) <= NEAR_DISTANCE)
          .sort((first, second) => getDistance(first.step, myStep) - getDistance(second.step, myStep))[0]
      : undefined;

  const handleDrop = ({ x, y }: Point) => {
    // 멍석에 내려놓으면 몸이 멍석 밖으로 나가지 않게 발 높이를 맞춘다.
    const place: Place = { location: "free", position_x: x, position_y: isOnMat({ x, y }) ? EXILE.y + EXILE_LYING_Y : y };
    restedRef.current = false;
    handleArrive(my_member_id, place);
    onMove(place);
    setDragPoint(null);
  };

  const guests = members.flatMap((member) =>
    isLobby(member.location) && isSettled(member)
      ? [
          {
            member_id: member.member_id,
            agent_name: member.agent_name,
            character: member.character,
            act: getAct(member),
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
      agent_name: member.agent_name,
      character: member.character,
      act: getAct(member),
      color: getRugColors(ROOMS[member.room].interior).fill,
      presence_color: PRESENCE[member.presence].color,
      seated: isAt(member, "meeting"),
      onSelect: isMe(member) ? goTo("meeting") : undefined,
    }));
  const getVisitor = (location: LocationKey): Visitor | undefined => {
    const member = members.find((candidate) => isAt(candidate, location));
    return (
      member && {
        agent_name: member.agent_name,
        character: member.character,
        act: getAct(member),
        presence_color: PRESENCE[member.presence].color,
      }
    );
  };

  const freeMembers = members
    .filter((member) => isAt(member, "free"))
    .map((member) => ({ member, step: getMemberStep(member) }))
    .sort((first, second) => first.step.y - second.step.y);
  // 멍석에 누운 사람들. 왼쪽부터 센다.
  const lyingIds = freeMembers
    .filter(({ step }) => isOnMat(step))
    .sort((first, second) => first.step.x - second.step.x)
    .map(({ member }) => member.member_id);
  // 이름표가 발밑에 있는 사람은 옆 사람의 발에 가리지 않게 나중에 그린다.
  const isNameBelow = (member: WorkplaceMember) => lyingIds.indexOf(member.member_id) % 2 === 1;
  freeMembers.sort((first, second) => Number(isNameBelow(first.member)) - Number(isNameBelow(second.member)));
  guests.sort((first, second) => (first.order % 2) - (second.order % 2));

  return (
    <svg viewBox={`0 0 ${PLAN.width} ${PLAN.height}`} className="block h-auto w-full" role="group" aria-label="1팀 작업장 배치도">
      <Building width={PLAN.width} height={PLAN.height} />
      <Lobby
        {...LOBBY}
        guests={guests}
        getHandler={(location: LobbyKey) => getSeatHandler(location)}
        onRest={handleRest}
        replay={{ member_id: my_member_id, count: replayCount }}
      />
      <ExileRoom
        {...EXILE}
        mat_open={lyingIds.length > 0}
        onSelectMat={goToExile}
      />
      <MeetingRoom {...MEETING} seats={seats} onOpenChat={me && isAt(me, "meeting") ? onOpenChat : undefined} />
      {members.map((member) => (
        <MemberRoom
          key={member.member_id}
          member={member}
          at_desk={isAt(member, "office")}
          act={getAct(member)}
          host_visitor={getVisitor(getHostSeat(member.room))}
          guest_visitor={getVisitor(getGuestSeat(member.room))}
          is_mine={isMe(member)}
          onSelectDesk={getDeskHandler(member)}
          onSelectGuestChair={getSeatHandler(getGuestSeat(member.room))}
          onEditName={onEditName}
          onChangeRole={onChangeRole}
        />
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
      {freeMembers.map(({ member, step }) => (
        <FreeMember
          key={member.member_id}
          member={member}
          step={step}
          act={getAct(member)}
          lying_order={Math.max(lyingIds.indexOf(member.member_id), 0)}
        />
      ))}
      {walkers.map((member) => (
        <WalkingMember
          key={`${member.member_id}-${member.location}-${member.position_x}-${member.position_y}`}
          member={member}
          path={getPath(arrived[member.member_id], member, member.room, (location) => getOrder(member, location))}
          onArrive={handleArrive}
        />
      ))}
      {me && dragPoint && <FreeMember member={me} step={dragPoint} lifted />}

      {interactions.map(({ actor, actorStep, targetStep, interaction_text }) =>
        interaction_text ? (
          <SpeechBubble key={actor.member_id} speaker={actorStep} listener={targetStep} text={interaction_text} />
        ) : (
          <TussleEffect key={actor.member_id} actor={actorStep} target={targetStep} character={actor.character} />
        )
      )}
      {members.map((member) =>
        member.emote ? (
          <EmoteBubble
            key={`${member.member_id}-${member.emote_at}`}
            step={getMemberStep(member)}
            emote={member.emote}
            visible={isSettled(member)}
          />
        ) : null
      )}

      {/* 끄는 동안에도 손잡이가 남아 있어야 마우스를 계속 따라간다. */}
      {me && hasArrived(me) && (
        <CharacterHandle
          step={getMemberStep(me)}
          onTap={() => setChoosingEmote(true)}
          onDrag={(point) => {
            setChoosingEmote(false);
            setDragPoint(point);
          }}
          onDrop={handleDrop}
          onCancel={() => setDragPoint(null)}
        />
      )}
      {me && myStep && neighbor && !choosingEmote && (
        <InteractionMenu
          me={myStep}
          other={neighbor.step}
          other_name={neighbor.member.agent_name}
          current={me.interaction?.target_member_id === neighbor.member.member_id ? me.interaction.interaction : undefined}
          speeches={[me, neighbor.member].flatMap(getSpeech)}
          onChoose={(interaction, position) => {
            const { member_id, agent_name } = neighbor.member;
            if (interaction === "talk") {
              onTalk({ ...position, target_member_id: member_id, target_name: agent_name, text: me.interaction?.interaction_text ?? "" });
            } else {
              onTussle(member_id);
            }
          }}
        />
      )}
      {myStep && choosingEmote && (
        <EmoteMenu
          step={myStep}
          onClose={closeEmoteMenu}
          onChoose={(emote) => {
            closeEmoteMenu();
            onEmote(emote);
          }}
        />
      )}
    </svg>
  );
}

export function TeamWorkplace() {
  const isAdmin = useAppStore((state) => state.isAdmin);
  const logout = useAppStore((state) => state.logout);
  const logoutAllWindows = useAppStore((state) => state.logoutAllWindows);
  const { data, error, moveTo, changeRole, changeCharacter, changeName, showEmote, interact, stopInteraction } =
    useWorkplace();
  const [editingName, setEditingName] = useState(false);
  const closeNameEditor = useCallback(() => setEditingName(false), []);
  const [talkDraft, setTalkDraft] = useState<TalkDraft | null>(null);
  const closeTalkEditor = useCallback(() => setTalkDraft(null), []);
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
  const me = members.find((member) => member.member_id === data.my_member_id);
  // 채팅은 회의실에 앉아 있는 동안에만 쓴다.
  const showsChat = chatOpen && me?.location === "meeting";
  const onlineCount = members.filter((member) => member.presence !== "offline").length;

  return (
    <section className="flex w-full flex-col gap-2">
      <header className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <GraduationCap className="size-7 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          <h1 className="text-2xl font-bold tracking-tight">{data.workplace_name}</h1>
          <Button variant="outline" size="sm" onClick={logoutAllWindows}>
            <LogOut aria-hidden="true" />
            로그아웃
          </Button>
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
        <div className="relative">
          <WorkplaceScene
            members={members}
            my_member_id={data.my_member_id}
            onMove={(place) => {
              setChatOpen(false);
              moveTo(place);
            }}
            onEditName={() => setEditingName(true)}
            onChangeRole={changeRole}
            onEmote={showEmote}
            onTalk={setTalkDraft}
            onTussle={(targetMemberId) => interact("tussle", targetMemberId, null)}
            onStopInteraction={stopInteraction}
            onOpenChat={() => setChatOpen(true)}
          />
          {talkDraft && (
            <TalkEditor
              draft={talkDraft}
              onSave={(text) => interact("talk", talkDraft.target_member_id, text)}
              onClose={closeTalkEditor}
            />
          )}
          {me && editingName && (
            <NameEditor room={me.room} name={me.agent_name} onSave={changeName} onClose={closeNameEditor} />
          )}
        </div>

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

        {/* 캐릭터 고르기는 항상 있고, 채팅을 열면 왼쪽 절반을 내준다. */}
        <div className={cn("grid gap-2", showsChat && "md:grid-cols-2")}>
          {showsChat && <WorkplaceChat onClose={() => setChatOpen(false)} />}
          {me && <WorkplaceCharacterPicker current={me.character} half={showsChat} onChoose={changeCharacter} />}
        </div>
      </div>
    </section>
  );
}
