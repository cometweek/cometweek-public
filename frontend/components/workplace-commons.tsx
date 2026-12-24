import type { ReactNode } from "react";
import { ChairButton, CharacterFigure, getTextWidth, SeatedLegs, type CharacterAct, type CharacterKey } from "@/components/workplace-characters";
import {
  Books,
  PendantLamp,
  PottedPlant,
  RoomShell,
  type Theme,
} from "@/components/workplace-offices";

type Point = { x: number; y: number };

const MEETING_THEME: Theme = { wall: "#e6d3b8", wall_stripe: "#eddcc4", panel: "#a9785a", trim: "#7c523a", floor: "#c39468", floor_line: "#a5774e", rug: "#6f4f83", rug_line: "#f0d9a0" };

const LIGHT_COLORS = ["#fca5a5", "#fde68a", "#86efac", "#93c5fd", "#f9a8d4"];

type MatColors = { fill: string; line: string };

const EXILE_MAT: MatColors = { fill: "#c9a765", line: "#fff1c9" };

/** 옆방과 중앙 회의실이 맞댄 벽을 뚫은 문. x는 두 방의 경계선이고, 회의실 쪽에 그 방 색의 매트를 깐다. */
export function SideDoor({ x, y, height, mat, meeting_side }: Point & { height: number; mat: MatColors; meeting_side: "left" | "right" }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${meeting_side === "right" ? 1 : -1} 1)`}>
      <rect x={-11} width={21} height={height} fill="#cf9f6f" />
      <path d={`M-0.5,0 V${height}`} stroke="#a5774e" strokeWidth={2} />
      <rect x={-12.5} y={-5} width={24} height={7} rx={2} fill="#7c523a" />
      <rect x={-12.5} y={height - 2} width={24} height={7} rx={2} fill="#7c523a" />
      <rect x={14} y={5} width={30} height={height - 10} rx={4} fill={mat.fill} />
      <rect x={17.5} y={8.5} width={23} height={height - 17} rx={2.5} fill="none" stroke={mat.line} strokeWidth={1.5} strokeDasharray="5 3" />
    </g>
  );
}

/** 건물 외벽과 로비 마루. */
export function Building({ width, height }: { width: number; height: number }) {
  return (
    <>
      <defs>
        <pattern id="workplace-planks" x={14} y={0} width={190} height={46} patternUnits="userSpaceOnUse">
          <rect width={190} height={46} fill="#d9ab7a" />
          <rect width={190} height={23} fill="#d5a573" />
          <path d="M0,0.6 H190 M0,23.6 H190 M50,0 V23 M145,23 V46" stroke="#bd8c5c" strokeWidth={1.3} />
        </pattern>
      </defs>
      <rect width={width} height={height} rx={16} fill="#6d4a33" />
      <rect x={5} y={5} width={width - 10} height={height - 16} rx={11} fill="#fff1d4" />
      <rect x={14} y={28} width={width - 28} height={height - 53} fill="url(#workplace-planks)" />

      {/* 전구 줄 */}
      <path d={`M14,10 Q${width / 4},24 ${width / 2},10 Q${(width * 3) / 4},24 ${width - 14},10`} fill="none" stroke="#5b3f2c" strokeWidth={1.4} />
      {Array.from({ length: 30 }, (_, index) => {
        const position = (index + 0.5) / 30;
        const local = (position % 0.5) * 2;
        return (
          <circle
            key={index}
            cx={14 + position * (width - 28)}
            cy={13 + 28 * local * (1 - local)}
            r={3.4}
            fill={LIGHT_COLORS[index % LIGHT_COLORS.length]}
          />
        );
      })}
    </>
  );
}

function RoomFrame({ width, height }: { width: number; height: number }) {
  return (
    <>
      <rect y={height} width={width} height={9} fill="#ad7656" />
      <rect width={width} height={height} fill="#fff1d4" />
    </>
  );
}

/** 썬베드. x, y는 방 안쪽 좌표이자 누운 캐릭터의 기준점이고, side는 머리를 두는 쪽이다. 뒤쪽 것부터 그리고, 이름표는 옆자리와 겹치지 않는 높이에 둔다. */
export const SUNBEDS: (Point & { label: string; side: "left" | "right"; name_y: number; cushion: string; shade: string; stripe?: string })[] = [
  { label: "왼쪽 뒤", x: 137, y: 118, side: "left", name_y: -54, cushion: "#fb8d78", shade: "#dc6b58" },
  { label: "오른쪽 뒤", x: 227, y: 118, side: "right", name_y: -74, cushion: "#fdf1d6", shade: "#e2cfa6" },
  { label: "왼쪽 앞", x: 79, y: 134, side: "left", name_y: 21, cushion: "#94d8cf", shade: "#6bb8b0" },
  { label: "오른쪽 앞", x: 285, y: 134, side: "right", name_y: 21, cushion: "#fdf4e0", shade: "#79aecb", stripe: "#8dbfd8" },
];

/** 썬베드와 누운 캐릭터를 같은 자리에 겹쳐 그리는 변환. */
export const getSunbedTransform = (side: "left" | "right") => `scale(${side === "left" ? 0.4 : -0.4} 0.4)`;

/** 나무 뼈대에 방석을 얹은 썬베드. 머리가 왼쪽인 모습으로 그리고 오른쪽은 뒤집는다. */
function Sunbed({ side, cushion, shade, stripe }: (typeof SUNBEDS)[number]) {
  const wood = "M-88,-37 L36,0 M36,0 L91,-20 M-74,-32 L-82,-7 M32,2 L24,26 M86,-17 L92,8 M26,20 L90,2 M-80,-14 L-40,-24";
  return (
    <g transform={getSunbedTransform(side)} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-92,-4 L20,32 L104,8 L20,-22 Z" fill="#3a2417" opacity={0.2} />
      <path d={wood} fill="none" stroke="#7b4a2c" strokeWidth={11} />
      <path d={wood} fill="none" stroke="#cf9462" strokeWidth={7} />
      <g stroke="#7b4a2c" strokeWidth={2.6} className="group-hover:brightness-105">
        <path d="M-43,-28 L37,-2 V6 L-43,-19 Z M37,-2 L90,-22 V-14 L37,6 Z" fill={shade} />
        <path d="M-43,-28 L7,-43 L90,-22 L37,-2 Z" fill={cushion} />
        <path d="M-78,-84 Q-78,-89 -73,-90 L-30,-97 Q-26,-97 -23,-93 L7,-43 L-43,-28 Z" fill={cushion} />
      </g>
      {stripe && (
        <path
          d="M-66,-88 L-31,-32 M-52,-91 L-17,-36 M-38,-93 L-4,-40 M-31,-32 L48,-7 M-17,-36 L62,-12 M-4,-40 L76,-17"
          fill="none"
          stroke={stripe}
          strokeWidth={6}
          strokeLinecap="butt"
        />
      )}
    </g>
  );
}

const PARASOL_XS = [-36, -23, -8, 8, 23, 36];

/** 기울어진 파라솔. 기준점은 모래에 꽂힌 자리다. */
function Parasol({ x, y, tilt, colors }: Point & { tilt: number; colors: string[] }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`} stroke="#7b4a2c" strokeLinejoin="round" pointerEvents="none">
      <path d="M0,0 V-66" stroke="#7b4a2c" strokeWidth={3.4} strokeLinecap="round" />
      <path d="M0,0 V-66" stroke="#eee6da" strokeWidth={2} strokeLinecap="round" />
      {colors.map((color, index) => {
        const [from, to] = [PARASOL_XS[index], PARASOL_XS[index + 1]];
        return (
          <path
            key={from}
            d={`M0,-64 Q${from * 0.85},-60 ${from},-41 Q${(from + to) / 2},-34 ${to},-41 Q${to * 0.85},-60 0,-64 Z`}
            fill={color}
            strokeWidth={1.1}
          />
        );
      })}
    </g>
  );
}

/** 유배지. 해 지는 해변에 파라솔 두 개와 썬베드 네 개가 있다. 빈 썬베드를 누르면 스스로 가서 눕는다. */
export function ExileRoom({ x, y, getBedHandler }: Point & { getBedHandler: (index: number) => (() => void) | undefined }) {
  return (
    <g transform={`translate(${x} ${y})`} role="group" aria-label="유배지">
      <RoomFrame width={400} height={156} />
      <defs>
        <linearGradient id="exile-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6d7fa8" />
          <stop offset="100%" stopColor="#f3b98f" />
        </linearGradient>
        <clipPath id="exile-room">
          <rect x={7} y={9} width={386} height={140} />
        </clipPath>
      </defs>
      <g clipPath="url(#exile-room)">
        <rect x={7} y={9} width={386} height={62} fill="url(#exile-sky)" />
        {/* 지는 해, 먹구름, 갈매기 */}
        <circle cx={262} cy={64} r={17} fill="#ffdf9a" />
        <g fill="#54618a" opacity={0.75}>
          <path d="M34,30 q2,-10 14,-8 q8,-9 19,-2 q14,-2 14,10 Z" />
          <path d="M196,24 q2,-7 10,-6 q7,-7 15,-1 q10,-1 10,7 Z" />
        </g>
        <path d="M148,33 q5,-5 9,0 q4,-5 9,0 M172,43 q4,-4 7,0 q3,-4 7,0" fill="none" stroke="#3b3f58" strokeWidth={1.6} strokeLinecap="round" />
        {/* 바다와 멀리 떠나는 배 */}
        <rect x={7} y={64} width={386} height={85} fill="#4f8fa8" />
        <path d="M250,68 h24 M254,73 h16 M20,78 q8,-4 16,0 t16,0 M330,76 q8,-4 16,0 t16,0 M22,98 q7,-3 14,0 t14,0 M356,104 q7,-3 14,0 t14,0" fill="none" stroke="#d6eef2" strokeWidth={1.6} strokeLinecap="round" opacity={0.75} />
        <path d="M196,65 h24 l-5,7 h-14 Z" fill="#6d4a33" />
        <path d="M207,64 V46 L219,62 Z" fill="#fff4dc" stroke="#6d4a33" strokeWidth={1} />

        {/* 모래사장 */}
        <path d="M22,152 Q30,104 96,92 Q190,76 300,92 Q374,104 384,152 Z" fill="#e8f3ef" opacity={0.7} />
        <path d="M32,152 Q42,108 102,97 Q192,82 296,97 Q364,108 374,152 Z" fill="#ecd096" />
        <path d="M92,112 h0.1 M150,104 h0.1 M214,102 h0.1 M262,112 h0.1 M340,132 h0.1 M60,138 h0.1 M286,140 h0.1" stroke="#c9a765" strokeWidth={3.4} strokeLinecap="round" />

        {/* 휘어진 소나무 */}
        <g transform="translate(330 122)">
          <ellipse cx={2} cy={2} rx={22} ry={4} fill="#3a2417" opacity={0.25} />
          <path d="M0,2 Q-10,-22 6,-40 Q14,-52 2,-68" fill="none" stroke="#7b4f2e" strokeWidth={7} strokeLinecap="round" />
          <path d="M4,-38 Q18,-42 26,-50" fill="none" stroke="#7b4f2e" strokeWidth={4} strokeLinecap="round" />
          <g fill="#4f7f4a" stroke="#38603a" strokeWidth={1.2}>
            <ellipse cx={0} cy={-72} rx={25} ry={10} />
            <ellipse cx={30} cy={-54} rx={18} ry={8} />
            <ellipse cx={-14} cy={-58} rx={15} ry={7} />
          </g>
        </g>

        <Parasol x={114} y={122} tilt={-9} colors={["#f8cd6b", "#fdf4e0", "#f98b7b", "#fdf4e0", "#94d8cf"]} />
        <Parasol x={250} y={122} tilt={9} colors={["#8dbfd8", "#fdf4e0", "#f8cd6b", "#fdf4e0", "#f98b7b"]} />
        {SUNBEDS.map((bed, index) => (
          <g key={bed.label} transform={`translate(${bed.x} ${bed.y})`} className="group">
            <ChairButton label={`유배지 ${bed.label} 썬베드에 눕기`} onSelect={getBedHandler(index)}>
              <Sunbed {...bed} />
            </ChairButton>
          </g>
        ))}
      </g>
    </g>
  );
}

/** 유배지 아래쪽 벽과 회의실 안쪽 벽을 잇는 문. 기준점은 회의실 왼쪽 위 모서리다. */
function BackDoor({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      {/* 유배지 벽이 뚫린 자리 */}
      <rect y={-13} width={36} height={22} fill="#c89a6e" />
      <rect x={-4} y={-15} width={5} height={26} rx={1.5} fill="#7c523a" />
      <rect x={35} y={-15} width={5} height={26} rx={1.5} fill="#7c523a" />
      {/* 열린 문 */}
      <rect x={-4} y={9} width={44} height={69} rx={1.5} fill="#7c523a" />
      <rect y={9} width={36} height={69} fill="#f3d6a6" />
      <path d="M0,78 L7,62 H29 L36,78 Z" fill="#c89a6e" />
      <path d="M0,9 L8,15 V66 L0,78 Z M36,9 L28,15 V66 L36,78 Z" fill="#b98a55" stroke="#7b4f2e" strokeWidth={1.2} />
      <path d="M6,42 v5 M30,42 v5" stroke="#f0c768" strokeWidth={1.8} strokeLinecap="round" />
      <rect x={-2} y={81} width={40} height={17} rx={3} fill={EXILE_MAT.fill} />
      <rect x={1} y={83.5} width={34} height={12} rx={2} fill="none" stroke={EXILE_MAT.line} strokeWidth={1.1} strokeDasharray="4 2.5" />
    </g>
  );
}

/** 의자가 바라보는 쪽. front는 정면이고, 나머지는 회의실 테이블 쪽으로 비스듬히 돌아앉는다. */
type SeatFacing = "front" | "front_right" | "front_left" | "back_right" | "back_left";

// 방 번호 순서대로 정해진 회의실 자리. 정사각형 꼭짓점에서 자기 방과 가까운 쪽이다. 회의실 안쪽 좌표이고, 앉은 캐릭터의 기준점이기도 하다.
export const MEETING_SEATS: (Point & { facing: SeatFacing })[] = [
  { x: 79, y: 170, facing: "front_right" },
  { x: 227, y: 170, facing: "front_left" },
  { x: 79, y: 302, facing: "back_right" },
  { x: 227, y: 302, facing: "back_left" },
];
export const SEATED_SCALE = 0.47;

export type MeetingSeat = {
  member_id: string;
  agent_name: string;
  character: CharacterKey;
  act?: CharacterAct;
  color: string;
  presence_color: string;
  seated: boolean;
  /** 내 의자에만 있다. 누르면 이 의자로 온다. */
  onSelect?: () => void;
};

/** 팔걸이가 둥근 의자. 앉은 캐릭터(children)는 좌석 위에 그리고, 왼쪽을 보는 의자는 캐릭터까지 함께 뒤집는다. */
export function LoungeChair({ x, y, color, facing, children }: Point & { color: string; facing: SeatFacing; children?: ReactNode }) {
  const edge = { stroke: "#3a2417", strokeOpacity: 0.32, strokeWidth: 1.3 };
  const is_back = facing.startsWith("back");
  // 비스듬히 놓인 의자는 등받이가 놓인 방향으로 기울인다.
  const skew = facing === "front" ? undefined : `skewY(${is_back ? 12 : -12})`;

  return (
    <g transform={`translate(${x} ${y})${facing.endsWith("left") ? " scale(-1 1)" : ""}`}>
      <ellipse cx={0} cy={17} rx={31} ry={7} fill="#3a2417" opacity={0.28} />
      {is_back ? (
        <>
          <g transform={skew}>
            <path d="M-28,-10 q0,-8 6,-8 q5,0 5,6 V8 h-11 Z M28,-10 q0,-8 -6,-8 q-5,0 -5,6 V8 h11 Z" fill={color} {...edge} />
            <ellipse cx={0} cy={-3} rx={21} ry={11.5} fill="#fff1d8" {...edge} />
          </g>
          {children}
          {/* 앉은 사람의 등을 가리는 등받이 뒷면 */}
          <g transform={skew}>
            <path d="M-28,-4 Q-28,-17 0,-17 Q28,-17 28,-4 V12 Q28,21 0,21 Q-28,21 -28,12 Z" fill={color} {...edge} />
            <path d="M-20,-5 Q0,-12 20,-5" fill="none" stroke="#ffffff" strokeWidth={1.6} strokeLinecap="round" opacity={0.35} />
          </g>
        </>
      ) : (
        <>
          <g transform={skew}>
            <path d="M-28,8 V-18 Q-28,-38 0,-38 Q28,-38 28,-18 V8 Q28,16 18,16 H-18 Q-28,16 -28,8 Z" fill={color} {...edge} />
            <path d="M-19,0 V-15 Q-19,-30 0,-30 Q19,-30 19,-15 V0 Z" fill="#ffffff" opacity={0.2} />
            <ellipse cx={0} cy={0} rx={21} ry={11.5} fill="#fff1d8" {...edge} />
          </g>
          {children}
          <g transform={skew}>
            <path d="M-29,-8 q0,-6 5,-6 q5,0 5,6 V8 q0,7 -5,7 q-5,0 -5,-7 Z M29,-8 q0,-6 -5,-6 q-5,0 -5,6 V8 q0,7 5,7 q5,0 5,-7 Z" fill={color} {...edge} />
          </g>
        </>
      )}
    </g>
  );
}

/** 앉거나 서 있는 사람의 이름표. 이름 앞의 동그라미는 접속 상태 색이다. */
export function NameTag({ x, y, name, presence_color }: Point & { name: string; presence_color: string }) {
  const text_width = getTextWidth(name, 12);
  const width = text_width + 31;
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <rect x={-width / 2} y={-9.5} width={width} height={19} rx={9.5} fill="#fffaf0" stroke="#7c523a" strokeWidth={0.8} />
      <circle cx={-width / 2 + 10} cy={0} r={3.4} fill={presence_color} />
      <text x={6.5} y={4.3} textAnchor="middle" fontSize={12} fontWeight={700} fill="#3f2a18">
        {name}
      </text>
    </g>
  );
}

/** 회의실 의자 하나. 앉아 있으면 캐릭터와 이름을 보여준다. */
function MeetingChair({ seat, position }: { seat: MeetingSeat; position: Point & { facing: SeatFacing } }) {
  const { x, y, facing } = position;
  const is_back = facing.startsWith("back");
  const is_left = facing.endsWith("left");
  // 뒤집어 그리는 의자에서는 동작하는 방향도 뒤집는다.
  const act: CharacterAct | undefined = seat.act && is_left ? { ...seat.act, direction: seat.act.direction === 1 ? -1 : 1 } : seat.act;

  return (
    <ChairButton label="회의실 내 의자로 가기" onSelect={seat.onSelect}>
      <LoungeChair x={x} y={y} color={seat.color} facing={facing}>
        {seat.seated && (
          <g transform={`scale(${SEATED_SCALE})`}>
            <CharacterFigure character={seat.character} act={act} view={is_back ? "back" : "side"} />
            {!is_back && <SeatedLegs character={seat.character} />}
          </g>
        )}
      </LoungeChair>
      {/* 아래쪽 자리는 의자 밑에, 위쪽 자리는 가운데 팀 채팅 단추와 겹치지 않게 바깥쪽 머리 위에 이름표를 둔다. */}
      {seat.seated && (
        <NameTag
          x={is_back ? x : x + (is_left ? 14 : -14)}
          y={is_back ? y + 31 : y - 84}
          name={seat.agent_name}
          presence_color={seat.presence_color}
        />
      )}
    </ChairButton>
  );
}

function RoundTable({ x, y }: Point) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={0} cy={24} rx={66} ry={27} fill="#3a2417" opacity={0.25} />
      <path d="M-12,20 h24 l6,28 h-36 Z" fill="#7b4f2e" />
      <path d="M-76,0 V9 A76,44 0 0 0 76,9 V0 Z" fill="#a86f3e" />
      <ellipse cx={0} cy={0} rx={76} ry={44} fill="#dfab70" />
      <ellipse cx={0} cy={-1} rx={68} ry={38} fill="#ebba82" />
      <ellipse cx={0} cy={-1} rx={68} ry={38} fill="none" stroke="#c98f54" strokeWidth={1} />

      {/* 네 자리의 노트와 머그컵 */}
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([side_x, side_y]) => (
        <g key={`${side_x}${side_y}`} transform={`translate(${side_x * 40} ${side_y * 18 - 1})`}>
          <g transform={`skewY(${side_x * side_y * -14})`}>
            <rect x={-9} y={-5.5} width={18} height={11} fill="#fffdf6" stroke="#c4b79f" strokeWidth={0.8} />
            <path d="M-6,-2 h12 M-6,1 h9" stroke="#b9c3cf" strokeWidth={1} />
          </g>
          <g transform={`translate(${side_x > 0 ? -21 : 14} ${side_y * 7 - 4})`}>
            <rect width={6.5} height={7.5} rx={1.4} fill="#fffaf0" stroke="#b9ab94" strokeWidth={0.8} />
            <path d="M6.5,1.6 q3.4,2.1 0,4.3" fill="none" stroke="#b9ab94" strokeWidth={1.1} />
          </g>
        </g>
      ))}

      {/* 가운데 화분 */}
      <ellipse cx={0} cy={6} rx={13} ry={4.5} fill="#3a2417" opacity={0.2} />
      <path d="M-8,-6 h16 l-2,12 h-12 Z" fill="#fff7e6" />
      <path d="M-8.6,-7.5 h17.2 v3.4 h-17.2 Z" fill="#e7d9bf" />
      <path d="M0,-7 q-15,-3 -15,-15 q12,1 15,13 q-4,-15 0,-21 q4,6 0,21 q3,-12 15,-13 q0,12 -15,15 Z" fill="#4f9152" />
    </g>
  );
}

/** 건물 한가운데의 회의실. 원형 테이블에 네 명이 정사각형 꼭짓점 자리로 둘러앉는다. */
export function MeetingRoom({
  x,
  y,
  scale,
  seats,
  onOpenChat,
}: Point & {
  scale: number;
  seats: MeetingSeat[];
  /** 내가 회의실에 앉아 있을 때만 있다. 발표 화면 아래에 팀 채팅 단추를 띄운다. */
  onOpenChat?: () => void;
}) {
  // 아래쪽 자리는 테이블보다 앞에 있으므로 나중에 그린다.
  const placed = MEETING_SEATS.map((position, index) => ({ position, seat: seats[index] })).filter(({ seat }) => seat);
  const inFront = placed.filter(({ position }) => position.facing.startsWith("back"));

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <RoomFrame width={306} height={402} />
      <RoomShell id="meeting" theme={MEETING_THEME} width={306} height={402} wall_bottom={78} rug={{ y: 238, rx: 132, ry: 92 }}>
        {/* 발표 화면 */}
        <rect x={101} y={19} width={104} height={50} rx={3} fill="#27313c" />
        <rect x={104} y={22} width={98} height={43} fill="#f7fbff" />
        <path d="M104,22 h98 v7 h-98 Z" fill="#6f4f83" />
        <path d="M108,25.5 h28" stroke="#f0d9a0" strokeWidth={1.8} strokeLinecap="round" />
        <path d="M110,61 v-9 h6 v9 Z M120,61 v-14 h6 v14 Z M130,61 v-19 h6 v19 Z M140,61 v-25 h6 v25 Z" fill="#7fb6dc" />
        <circle cx={176} cy={47} r={12.5} fill="#f2c14e" />
        <path d="M176,47 V34.5 A12.5,12.5 0 0 1 186.8,53.2 Z" fill="#6fbf9a" />
        <path d="M176,47 L186.8,53.2 A12.5,12.5 0 0 1 172.7,59 Z" fill="#e58ba8" />

        {/* 책장 겸 음료 수납장 */}
        <g transform="translate(20 50)">
          <ellipse cx={31} cy={38} rx={35} ry={3} fill="#3a2417" opacity={0.28} />
          <rect y={0} width={62} height={37} rx={2} fill="#8a5a36" />
          <path d="M3,4 h27 v14 h-27 Z M32,4 h27 v14 h-27 Z M3,20 h27 v14 h-27 Z M32,20 h27 v14 h-27 Z" fill="#53331f" />
          <Books x={5} y={18} count={5} height={12} />
          <Books x={35} y={34} count={5} height={12} />
          <circle cx={46} cy={13} r={4.6} fill="#f0b45f" />
          <path d="M8,34 v-9 h16 v9 Z" fill="#83b5b0" />
          <rect x={6} y={-15} width={15} height={15} rx={2} fill="#c94f45" />
          <rect x={9} y={-9} width={9} height={8} rx={1} fill="#3a2a28" />
          <path d="M28,-7 h6 l-1,7 h-4 Z M37,-7 h6 l-1,7 h-4 Z" fill="#fffaf0" stroke="#c4b79f" strokeWidth={0.7} />
          <path d="M50,0 v-6 h7 v6 Z" fill="#c26b3f" />
          <path d="M53.5,-5 q-7,-3 -6,-10 q6,1 6,8 q0,-8 6,-9 q1,8 -6,11 Z" fill="#4f9152" />
        </g>
        <PendantLamp x={93} />
        <PendantLamp x={213} />
        <BackDoor x={228} />

        {placed
          .filter(({ position }) => !position.facing.startsWith("back"))
          .map(({ position, seat }) => (
            <MeetingChair key={seat.member_id} position={position} seat={seat} />
          ))}
        <RoundTable x={153} y={232} />
        {inFront.map(({ position, seat }) => (
          <MeetingChair key={seat.member_id} position={position} seat={seat} />
        ))}

        {onOpenChat && (
          <ChairButton label="팀 채팅 열기" onSelect={onOpenChat}>
            <rect x={117} y={72} width={72} height={21} rx={10.5} fill="#10805c" stroke="#fffaf0" strokeWidth={1.4} />
            <path d="M126,78.5 h11 q2,0 2,2 v4 q0,2 -2,2 h-6 l-3.5,3 v-3 h-1.5 q-2,0 -2,-2 v-4 q0,-2 2,-2 Z" fill="#ffffff" />
            <text x={162} y={86.8} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="#ffffff">
              팀 채팅
            </text>
          </ChairButton>
        )}

        <PottedPlant x={84} y={390} pot="#f4f1ea" />
        <PottedPlant x={222} y={390} pot="#f4f1ea" />
      </RoomShell>

      {/* 로비로 나가는 유리문 */}
      <rect x={121} y={394} width={64} height={17.5} fill="#7c523a" />
      <rect x={125} y={396.5} width={56} height={13} fill="#bfe3ea" />
      <path d="M131,396.5 h8 l-6,13 h-8 Z M160,396.5 h8 l-6,13 h-8 Z" fill="#ffffff" opacity={0.5} />
      <path d="M153,396 V410" stroke="#7c523a" strokeWidth={3} />
      <path d="M149,401 v4 M157,401 v4" stroke="#f0c768" strokeWidth={1.6} strokeLinecap="round" />
    </g>
  );
}
