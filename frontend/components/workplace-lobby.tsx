import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChairButton,
  CharacterFigure,
  FEET_COLORS,
  type CharacterAct,
  type CharacterKey,
} from "@/components/workplace-characters";
import { NameTag } from "@/components/workplace-commons";
import { PottedPlant } from "@/components/workplace-offices";

type Point = { x: number; y: number };

export type SofaKey = "sofa_1" | "sofa_2" | "sofa_3" | "sofa_4";
export type PantryKey = "coffee" | "water" | "snack";
export type LobbyKey = SofaKey | PantryKey;

export type LobbyGuest = {
  member_id: string;
  agent_name: string;
  character: CharacterKey;
  act?: CharacterAct;
  order: number;
  location: LobbyKey;
  presence_color: string;
};

// 회의실 의자에 앉은 캐릭터와 화면에서 같은 크기로 보이게 하는 배율이다.
const GUEST_SCALE = 0.4725;

const SOFAS = [
  { x: 134, color: "#e0a04b", light: "#efbd74", dark: "#c4842f", seats: ["sofa_1", "sofa_2"] },
  { x: 356, color: "#5f9db5", light: "#83b9ce", dark: "#467f96", seats: ["sofa_3", "sofa_4"] },
] as const;
const SOFA_SEAT_Y = 84;
const SEAT_OFFSETS = [-35, 35];
const PILLOW_COLORS = ["#ffe08a", "#a9d8ee"];

const PANTRY_FLOOR_Y = 109;

// 탕비실 기구마다 첫 사람이 서는 곳과, 뒤에 온 사람이 옆으로 늘어서는 간격.
const PANTRY_SPOTS: Record<PantryKey, { x: number; step: number }> = {
  water: { x: 676, step: 48 },
  coffee: { x: 872, step: 48 },
  snack: { x: 1000, step: -48 },
};

export const isPantry = (location: LobbyKey): location is PantryKey => location in PANTRY_SPOTS;

/** 로비 안에서 캐릭터가 앉거나 서는 곳. order는 탕비실의 같은 기구 앞에 선 순서(0부터)다. */
export function getLobbySpot(location: LobbyKey, order: number): Point {
  if (isPantry(location)) return { x: PANTRY_SPOTS[location].x + order * PANTRY_SPOTS[location].step, y: PANTRY_FLOOR_Y };
  const index = Number(location.slice(-1)) - 1;
  return { x: SOFAS[Math.floor(index / 2)].x + SEAT_OFFSETS[index % 2], y: SOFA_SEAT_Y };
}

function GuestTag({ guest, x, y }: Point & { guest: LobbyGuest }) {
  return (
    <NameTag x={x} y={y} name={guest.agent_name} presence_color={guest.presence_color} />
  );
}

/** 두 명이 앉는 소파. 쿠션 하나하나가 단추다. */
function LobbySofa({
  sofa,
  guests,
  getHandler,
}: {
  sofa: (typeof SOFAS)[number];
  guests: LobbyGuest[];
  getHandler: (location: LobbyKey) => (() => void) | undefined;
}) {
  const edge = { stroke: "#3a2417", strokeOpacity: 0.3, strokeWidth: 1.2 };
  const seats = sofa.seats.map((location, index) => ({
    location,
    x: SEAT_OFFSETS[index],
    pillow: PILLOW_COLORS[index],
    guest: guests.find((guest) => guest.location === location),
  }));
  // 둘이 나란히 앉으면 이름표가 겹치지 않게 위아래로 어긋나게 둔다.
  const tag_ys = seats.every(({ guest }) => guest) ? [3, 22] : [14, 14];

  return (
    <g transform={`translate(${sofa.x} ${SOFA_SEAT_Y})`}>
      <ellipse cx={0} cy={25} rx={98} ry={6} fill="#3a2417" opacity={0.28} />
      <path d="M-72,18 v8 M72,18 v8" stroke="#7b4f2e" strokeWidth={6} strokeLinecap="round" />
      <rect x={-84} y={-52} width={168} height={70} rx={15} fill={sofa.color} {...edge} />

      {seats.map(({ location, x, pillow, guest }, index) => (
        <ChairButton key={location} label={`소파 ${location.slice(-1)}번 자리에 앉기`} onSelect={getHandler(location)}>
          <rect x={x - 34} y={-46} width={68} height={46} rx={9} fill={sofa.light} {...edge} />
          <rect x={x - 35} y={-7} width={70} height={16} rx={6} fill={sofa.light} {...edge} />
          <rect
            x={x - 14}
            y={-35}
            width={28}
            height={28}
            rx={5}
            fill={pillow}
            transform={`rotate(${index === 0 ? -9 : 9} ${x} -21)`}
            {...edge}
          />
          {guest && (
            <g transform={`translate(${x} 2) scale(${GUEST_SCALE})`}>
              <CharacterFigure character={guest.character} act={guest.act} />
            </g>
          )}
        </ChairButton>
      ))}

      <g pointerEvents="none">
        <rect x={-76} y={6} width={152} height={15} rx={5} fill={sofa.color} {...edge} />
        {[-1, 1].map((side) => (
          <rect key={side} x={side * 84 - 11} y={-24} width={22} height={46} rx={9} fill={sofa.dark} {...edge} />
        ))}
        {seats.map(({ location, x, guest }, index) => guest && <GuestTag key={location} guest={guest} x={x} y={tag_ys[index]} />)}
      </g>
    </g>
  );
}

function CoffeeTable({ x, y }: Point) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={0} cy={17} rx={24} ry={4} fill="#3a2417" opacity={0.3} />
      <path d="M-15,2 l-3,14 M15,2 l3,14" stroke="#7b4f2e" strokeWidth={3} strokeLinecap="round" />
      <ellipse cx={0} cy={2} rx={24} ry={7} fill="#a86f3e" />
      <ellipse cx={0} cy={0} rx={24} ry={7} fill="#dfab70" />
      <path d="M-14,-2 h12 l2,4 h-13 Z" fill="#83b5b0" />
      <rect x={6} y={-8} width={7} height={8} rx={1.4} fill="#fffaf0" stroke="#b9ab94" strokeWidth={0.8} />
    </g>
  );
}

function FloorLamp({ x, y }: Point) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={0} cy={0} rx={10} ry={3} fill="#3a2417" opacity={0.3} />
      <circle cx={0} cy={-68} r={26} fill="#fff2b8" opacity={0.3} />
      <path d="M0,-2 V-64" stroke="#5b3f2c" strokeWidth={2.4} />
      <ellipse cx={0} cy={-2} rx={8} ry={2.6} fill="#5b3f2c" />
      <path d="M-14,-57 L-9,-79 H9 L14,-57 Z" fill="#ffe2a0" stroke="#d9a94f" strokeWidth={1} />
    </g>
  );
}

function CoffeeMachine() {
  return (
    <g transform="translate(799 50)">
      <rect x={0} y={-46} width={48} height={46} rx={5} fill="#c94f45" stroke="#8d3029" strokeWidth={1.2} />
      <rect x={0} y={-46} width={48} height={11} rx={5} fill="#de6a5e" />
      <rect x={7} y={-28} width={34} height={23} rx={2} fill="#3a2a28" />
      <path d="M19,-28 h10 v5 h-3 v3 h-4 v-3 h-3 Z" fill="#c9ced6" />
      <path d="M18,-16 h12 l-1.5,11 h-9 Z" fill="#fffaf0" stroke="#c4b79f" strokeWidth={0.8} />
      <path d="M21,-19 q-2,-3 0,-5 M27,-19 q-2,-3 0,-5" fill="none" stroke="#ffffff" strokeWidth={1.1} strokeLinecap="round" opacity={0.7} />
      <rect x={4} y={-4} width={40} height={4} rx={1} fill="#8d3029" />
      <circle cx={39} cy={-40.5} r={2.2} fill="#86efac" />
      <path d="M7,-40.5 h16" stroke="#ffd9c9" strokeWidth={2.4} strokeLinecap="round" />
    </g>
  );
}

/** 쿠키 병, 도넛 진열대, 과자 바구니. */
function Snacks() {
  return (
    <g transform="translate(1024 50) scale(0.9)">
      {/* 도넛 진열대 */}
      <path d="M0,-4 V-17 Q0,-31 22,-31 Q44,-31 44,-17 V-4 Z" fill="#e4f4f5" opacity={0.85} stroke="#a9c9cc" strokeWidth={1} />
      <circle cx={22} cy={-32} r={2.4} fill="#8a5a36" />
      {[9, 22, 35].map((x, index) => (
        <g key={x}>
          <circle cx={x} cy={-11} r={6.2} fill="#d99a57" />
          <circle cx={x} cy={-12} r={5.4} fill={["#f3a9c0", "#8a5a36", "#ffe08a"][index]} />
          <circle cx={x} cy={-11.5} r={1.8} fill="#e4f4f5" />
        </g>
      ))}
      <rect x={-3} y={-4} width={50} height={4} rx={1.5} fill="#8a5a36" />
      {/* 쿠키 병 */}
      <rect x={52} y={-28} width={26} height={28} rx={5} fill="#eef7f7" stroke="#a9c9cc" strokeWidth={1} />
      <rect x={54} y={-34} width={22} height={7} rx={2} fill="#c94f45" />
      {[[59, -6], [70, -6], [64, -14], [72, -16], [58, -18]].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <circle cx={x} cy={y} r={5} fill="#d9a05b" stroke="#a86f3e" strokeWidth={0.7} />
          <path d={`M${x - 2},${y - 1} h0.1 M${x + 1.6},${y + 1.6} h0.1 M${x + 1},${y - 2.4} h0.1`} stroke="#5b3626" strokeWidth={1.7} strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
}

/** 바닥에 세워 둔 정수기. */
function WaterDispenser() {
  return (
    <g transform="translate(620 0)">
      <ellipse cx={16} cy={104} rx={21} ry={4} fill="#3a2417" opacity={0.3} />
      <path d="M7,40 V20 Q7,13 16,13 Q25,13 25,20 V40 Z" fill="#8fd0ee" stroke="#4f97b8" strokeWidth={1.2} />
      <path d="M7.6,24 Q16,28 24.4,24 V40 H7.6 Z" fill="#5fb3dc" />
      <path d="M11,18 V36" stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" opacity={0.6} />
      <circle cx={18} cy={31} r={1.5} fill="#ffffff" opacity={0.75} />
      <circle cx={21} cy={27} r={1} fill="#ffffff" opacity={0.75} />
      <rect x={0} y={39} width={32} height={65} rx={4} fill="#f5f8fb" stroke="#9fb0c0" strokeWidth={1.2} />
      <rect x={4} y={48} width={24} height={23} rx={2} fill="#c9d6e2" />
      <rect x={8} y={47} width={5} height={7} rx={1.2} fill="#e2574c" />
      <rect x={19} y={47} width={5} height={7} rx={1.2} fill="#3f8fd0" />
      <path d="M17.5,60 h8 l-1,9 h-6 Z" fill="#eef9ff" stroke="#8fb8c9" strokeWidth={0.8} />
      <path d="M21.5,55 V61" stroke="#6fc0e6" strokeWidth={1.6} strokeLinecap="round" />
      <rect x={3} y={70} width={26} height={3} rx={1} fill="#8b9bab" />
      <rect x={5} y={78} width={22} height={21} rx={2} fill="#e6edf4" stroke="#b9c6d3" strokeWidth={0.9} />
    </g>
  );
}

/** 누를 수 있는 기구. 뒤에서 은은한 빛이 숨쉬듯 밝아지고, 커서를 올리면 살짝 떠오른다. */
function Station({
  label,
  halo,
  onSelect,
  children,
}: {
  label: string;
  halo: Point & { rx: number; ry: number };
  onSelect?: () => void;
  children: ReactNode;
}) {
  return (
    <ChairButton label={label} onSelect={onSelect}>
      <ellipse
        cx={halo.x}
        cy={halo.y}
        rx={halo.rx}
        ry={halo.ry}
        fill="url(#pantry-halo)"
        className="motion-safe:animate-[pulse_2.6s_ease-in-out_infinite]"
      />
      <g className="[filter:drop-shadow(0_0_1.6px_#fff6cf)] transition-[filter,translate] duration-200 hover:-translate-y-[2px] hover:[filter:drop-shadow(0_0_4px_#fff3b8)_brightness(1.07)]">
        {children}
      </g>
    </ChairButton>
  );
}

/** 손에 든 것: 머그컵, 물컵, 쿠키. */
function HeldItem({ action }: { action: PantryKey }) {
  if (action === "snack") {
    return (
      <>
        <circle cx={0} cy={-10} r={16} fill="#d9a05b" stroke="#a86f3e" strokeWidth={2} />
        <path d="M-6,-15 h0.1 M5,-18 h0.1 M7,-6 h0.1 M-5,-4 h0.1" stroke="#5b3626" strokeWidth={5} strokeLinecap="round" />
      </>
    );
  }
  if (action === "water") {
    return (
      <>
        <path d="M-13,-28 h26 l-3,38 h-20 Z" fill="#f2fbff" stroke="#7fb0c6" strokeWidth={2} strokeLinejoin="round" />
        <path d="M-12,-17 h24 l-2.2,25 h-19.6 Z" fill="#7cc6ea" />
        <path d="M-7,-22 l1.6,26" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" opacity={0.75} />
      </>
    );
  }
  return (
    <>
      <path d="M13,-18 q13,1 11,11 q-2,8 -13,7" fill="none" stroke="#c4b79f" strokeWidth={4.5} />
      <path d="M-15,-24 h30 l-3,30 q-1,4 -5,4 h-14 q-4,0 -5,-4 Z" fill="#fffaf0" stroke="#b9ab94" strokeWidth={2} />
      <ellipse cx={0} cy={-24} rx={15} ry={4.5} fill="#6b3f24" stroke="#b9ab94" strokeWidth={2} />
    </>
  );
}

const SPARKLES = [
  { x: -96, y: -128, size: 17, color: "#ffe066" },
  { x: 98, y: -134, size: 19, color: "#ffe066" },
  { x: -108, y: -66, size: 13, color: "#ffffff" },
  { x: 108, y: -70, size: 13, color: "#ffffff" },
  { x: -56, y: -178, size: 13, color: "#ffc6dd" },
  { x: 60, y: -182, size: 13, color: "#bfe9ff" },
  { x: -92, y: -18, size: 11, color: "#bfe9ff" },
  { x: 92, y: -20, size: 11, color: "#ffc6dd" },
];

/** 캐릭터 뒤에서 차례로 반짝이는 별. */
function Sparkles() {
  const groupRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const stars = Array.from(groupRef.current?.children ?? []);
    const animations = stars.map((star, index) =>
      star.animate(
        [
          { transform: "scale(0) rotate(-30deg)", opacity: 0 },
          { transform: "scale(1.15) rotate(10deg)", opacity: 1 },
          { transform: "scale(0) rotate(45deg)", opacity: 0 },
        ],
        { duration: 620, delay: (index % 4) * 130, iterations: 2, fill: "both", easing: "ease-in-out" }
      )
    );
    return () => animations.forEach((animation) => animation.cancel());
  }, []);

  return (
    <g>
      <circle cx={0} cy={-85} r={125} fill="url(#pantry-halo)" />
      <g ref={groupRef}>
        {SPARKLES.map(({ x, y, size, color }) => (
          <path
            key={`${x}${y}`}
            d={`M${x},${y - size} Q${x + size * 0.18},${y - size * 0.18} ${x + size},${y} Q${x + size * 0.18},${y + size * 0.18} ${x},${y + size} Q${x - size * 0.18},${y + size * 0.18} ${x - size},${y} Q${x - size * 0.18},${y - size * 0.18} ${x},${y - size} Z`}
            fill={color}
            stroke="#e0a030"
            strokeWidth={1.4}
            style={{ transformBox: "fill-box", transformOrigin: "center" }}
          />
        ))}
      </g>
    </g>
  );
}

const CONSUME_MS: Record<PantryKey, number> = { coffee: 2600, water: 2400, snack: 2200 };
const CONSUME_COUNT = 1;
const JUMP_MS = 620;
const JUMP_COUNT = 2;

/** 한 번 마시거나 먹고, 웃으며 만세 점프를 두 번 한 뒤 기본 자세로 돌아오는 캐릭터. */
function PantryGuest({ guest, action, onRest }: { guest: LobbyGuest; action: PantryKey; onRest: (memberId: string) => void }) {
  const [phase, setPhase] = useState<"consuming" | "cheering" | "resting">("consuming");
  const handRef = useRef<SVGGElement>(null);
  const bodyRef = useRef<SVGGElement>(null);
  const jumpRef = useRef<SVGGElement>(null);
  const { member_id } = guest;
  const { x, y } = getLobbySpot(action, guest.order);

  useEffect(() => {
    if (phase !== "consuming" || !handRef.current || !bodyRef.current) return;
    // 움직임을 줄인 설정에서는 동작 없이 바로 기본 자세로 둔다.
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timing = { duration: reduced ? 0 : CONSUME_MS[action], iterations: CONSUME_COUNT, easing: "ease-in-out" };
    const low = "translate(27px, -36px) rotate(0deg)";
    const high = action === "snack" ? "translate(8px, -80px) rotate(-8deg)" : "translate(9px, -78px) rotate(-24deg)";
    const hand = handRef.current.animate(
      [
        { transform: low, offset: 0 },
        { transform: low, offset: 0.12 },
        { transform: high, offset: 0.38 },
        { transform: high, offset: 0.7 },
        { transform: low, offset: 0.92 },
        { transform: low, offset: 1 },
      ],
      timing
    );
    // 마실 때는 고개를 살짝 젖히고, 먹을 때는 오물거린다.
    const body = bodyRef.current.animate(
      action === "snack"
        ? [0, 0.42, 0.49, 0.56, 0.63, 0.7, 0.77, 0.84, 1].map((offset, index) => ({
            transform: index % 2 === 0 ? "scale(1, 1)" : "scale(1.03, 0.965)",
            offset,
          }))
        : [
            { transform: "rotate(0deg)", offset: 0 },
            { transform: "rotate(0deg)", offset: 0.32 },
            { transform: "rotate(-4deg)", offset: 0.48 },
            { transform: "rotate(-4deg)", offset: 0.68 },
            { transform: "rotate(0deg)", offset: 0.88 },
            { transform: "rotate(0deg)", offset: 1 },
          ],
      timing
    );
    hand.onfinish = () => setPhase(reduced ? "resting" : "cheering");
    return () => {
      hand.onfinish = null;
      hand.cancel();
      body.cancel();
    };
  }, [phase, action]);

  useEffect(() => {
    if (phase !== "cheering" || !jumpRef.current) return;
    const jump = jumpRef.current.animate(
      [
        { transform: "translateY(0px) scale(1, 1)", offset: 0, easing: "ease-out" },
        { transform: "translateY(0px) scale(1.06, 0.92)", offset: 0.16, easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
        { transform: "translateY(-15px) scale(0.98, 1.03)", offset: 0.52, easing: "cubic-bezier(0.6, 0, 0.8, 0.4)" },
        { transform: "translateY(0px) scale(1.05, 0.94)", offset: 0.88, easing: "ease-out" },
        { transform: "translateY(0px) scale(1, 1)", offset: 1 },
      ],
      { duration: JUMP_MS, delay: 180, endDelay: 220, iterations: JUMP_COUNT }
    );
    jump.onfinish = () => setPhase("resting");
    return () => {
      jump.onfinish = null;
      jump.cancel();
    };
  }, [phase]);

  useEffect(() => {
    if (phase === "resting") onRest(member_id);
  }, [phase, member_id, onRest]);

  return (
    <g style={{ transform: `translate(${x}px, ${y}px)`, transition: "transform 0.4s ease" }} data-action={action} data-phase={phase}>
      <ellipse cx={0} cy={1} rx={24} ry={4.5} fill="#3a2417" opacity={0.3} />
      {phase === "cheering" && (
        <g transform={`scale(${GUEST_SCALE})`}>
          <Sparkles />
        </g>
      )}
      <g ref={jumpRef}>
        <g transform={`scale(${GUEST_SCALE})`}>
          <g ref={bodyRef}>
            <CharacterFigure character={guest.character} walking cheering={phase === "cheering"} act={guest.act} />
          </g>
          {phase === "consuming" && (
            <g ref={handRef} style={{ transform: "translate(27px, -36px)" }}>
              <HeldItem action={action} />
              <ellipse cx={0} cy={6} rx={12} ry={8.5} fill={FEET_COLORS[guest.character]} stroke="#5b3f2c" strokeWidth={2} />
            </g>
          )}
        </g>
        {/* 줄을 서면 옆 사람의 이름표는 발밑에 둔다. */}
        <GuestTag guest={guest} x={0} y={guest.order % 2 === 1 ? -3 : -83} />
      </g>
    </g>
  );
}

type LobbyActions = {
  /** 그 자리를 누르면 할 일. 다른 사람이 앉은 자리면 없다. */
  getHandler: (location: LobbyKey) => (() => void) | undefined;
  /** 탕비실에서 동작을 마치고 기본 자세로 돌아왔을 때. */
  onRest: (memberId: string) => void;
  /** 이미 서 있는 기구를 다시 눌러 동작을 되풀이한 횟수. */
  replay: { member_id: string; count: number };
};

function Pantry({ guests, getHandler, onRest, replay }: LobbyActions & { guests: LobbyGuest[] }) {
  return (
    <g>
      <defs>
        <radialGradient id="pantry-halo">
          <stop offset="0%" stopColor="#fff6c9" stopOpacity={0.95} />
          <stop offset="55%" stopColor="#ffe9a0" stopOpacity={0.5} />
          <stop offset="100%" stopColor="#ffe9a0" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={877} cy={98} rx={224} ry={6} fill="#3a2417" opacity={0.28} />
      <rect x={660} y={54} width={434} height={43} rx={2} fill="#b57e48" />
      {Array.from({ length: 8 }, (_, index) => (
        <g key={index}>
          <rect x={666 + index * 53.4} y={62} width={48} height={30} rx={2} fill="#bd8850" stroke="#8d5c2f" strokeWidth={1.2} />
          <rect x={684 + index * 53.4} y={66} width={12} height={2.6} rx={1.3} fill="#f1cf8f" />
        </g>
      ))}
      <rect x={656} y={49} width={442} height={7} rx={2} fill="#fff1d4" stroke="#d9c39c" strokeWidth={0.8} />

      {/* 가운데 소품: 컵, 과일 그릇, 전기 주전자, 전자레인지 */}
      {[666, 679, 692].map((x) => (
        <path key={x} d={`M${x},27 h10 l-1.4,22 h-7.2 Z M${x},34 h10 M${x},41 h10`} fill="#fffaf0" stroke="#c4b79f" strokeWidth={1} />
      ))}
      <g transform="translate(-110 0)">
        <circle cx={838} cy={36} r={6.5} fill="#e2574c" />
        <circle cx={850} cy={35} r={6.5} fill="#f0b45f" />
        <circle cx={861} cy={37} r={6} fill="#8dbb58" />
        <path d="M826,38 h46 q-3,11 -13,11 h-20 q-10,0 -13,-11 Z" fill="#f7efe0" stroke="#c4b79f" strokeWidth={1} />
      </g>
      <path d="M899,49 l3,-24 h16 l3,24 Z" fill="#8fb8c9" stroke="#5f8799" strokeWidth={1.1} />
      <path d="M920,29 q10,3 6,15 M903,25 q7,-6 14,0" fill="none" stroke="#5f8799" strokeWidth={2.6} strokeLinecap="round" />
      <g transform="translate(40 0)">
        <rect x={908} y={21} width={52} height={28} rx={3} fill="#dfe4ec" stroke="#8b96a8" strokeWidth={1.2} />
        <rect x={912} y={25} width={33} height={20} rx={2} fill="#33414f" />
        <path d="M916,41 l10,-14 M922,42 l10,-14" stroke="#ffffff" strokeWidth={1.4} opacity={0.35} />
        <path d="M949,28 h7 M949,33 h7 M949,38 h7" stroke="#8b96a8" strokeWidth={2} strokeLinecap="round" />
      </g>

      <Station label="정수기에서 물 마시기" halo={{ x: 636, y: 56, rx: 36, ry: 62 }} onSelect={getHandler("water")}>
        <WaterDispenser />
      </Station>
      <Station label="커피머신에서 커피 마시기" halo={{ x: 823, y: 27, rx: 46, ry: 38 }} onSelect={getHandler("coffee")}>
        <CoffeeMachine />
      </Station>
      <Station label="다과 먹기" halo={{ x: 1059, y: 33, rx: 56, ry: 33 }} onSelect={getHandler("snack")}>
        <rect x={1018} y={16} width={78} height={34} fill="transparent" />
        <Snacks />
      </Station>

      {/* 앞에 선 사람이 기구를 누르는 것을 막지 않게 한다. */}
      <g pointerEvents="none">
        {guests.map((guest) =>
          isPantry(guest.location) ? (
            <PantryGuest
              key={`${guest.member_id}-${guest.location}-${guest.member_id === replay.member_id ? replay.count : 0}`}
              guest={guest}
              action={guest.location}
              onRest={onRest}
            />
          ) : null
        )}
      </g>
    </g>
  );
}

/** 건물 아래쪽 공용 로비. 왼쪽은 소파, 오른쪽은 탕비실. 안쪽 좌표는 1102x118이다. */
export function Lobby({
  x,
  y,
  scale,
  guests,
  ...actions
}: Point & LobbyActions & { scale: number; guests: LobbyGuest[] }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx={245} cy={96} rx={212} ry={19} fill="#3f7a72" />
      <ellipse cx={245} cy={96} rx={204} ry={15.5} fill="none" stroke="#d8efe6" strokeWidth={1.6} strokeDasharray="7 4" />
      <PottedPlant x={24} y={104} />
      {SOFAS.map((sofa) => (
        <LobbySofa key={sofa.seats[0]} sofa={sofa} guests={guests} getHandler={actions.getHandler} />
      ))}
      <CoffeeTable x={245} y={92} />
      <FloorLamp x={468} y={100} />

      {/* 현관 */}
      <g transform="translate(0 18.7)">
        <rect x={501} y={74} width={100} height={22} rx={3} fill="#6f4f83" />
        <rect x={505} y={77.5} width={92} height={15} rx={2} fill="none" stroke="#f0d9a0" strokeWidth={1.4} strokeDasharray="5 3" />
        <rect x={489} y={99} width={124} height={19} rx={2} fill="#6d4a33" />
        <rect x={495} y={101} width={112} height={14} fill="#bfe3ea" />
        <path d="M505,101 h12 l-7,14 h-12 Z M562,101 h12 l-7,14 h-12 Z" fill="#ffffff" opacity={0.5} />
        <path d="M551,101 V115" stroke="#6d4a33" strokeWidth={4} />
        <path d="M544,105 v6 M558,105 v6" stroke="#f0c768" strokeWidth={2.2} strokeLinecap="round" />
      </g>

      <Pantry guests={guests} {...actions} />
    </g>
  );
}
