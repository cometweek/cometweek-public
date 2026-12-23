import type { ReactNode } from "react";
import { ChairButton, CharacterFigure, getTextWidth, OfficeDesk, type CharacterAct, type CharacterKey } from "@/components/workplace-characters";
import {
  Books,
  OfficeWindow,
  PendantLamp,
  PottedPlant,
  RoomShell,
  type Theme,
} from "@/components/workplace-offices";

type Point = { x: number; y: number };

const EMPTY_THEME: Theme = { wall: "#a5cdc6", wall_stripe: "#b1d6d0", panel: "#74a59c", trim: "#4f7f77", floor: "#c89a6e", floor_line: "#aa7d53", rug: "#3f7a72", rug_line: "#d8efe6" };
const MEETING_THEME: Theme = { wall: "#e6d3b8", wall_stripe: "#eddcc4", panel: "#a9785a", trim: "#7c523a", floor: "#c39468", floor_line: "#a5774e", rug: "#6f4f83", rug_line: "#f0d9a0" };

const LIGHT_COLORS = ["#fca5a5", "#fde68a", "#86efac", "#93c5fd", "#f9a8d4"];

type MatColors = { fill: string; line: string };

const EMPTY_MAT: MatColors = { fill: EMPTY_THEME.rug, line: EMPTY_THEME.rug_line };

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

/** 아직 쓰임을 정하지 않은 빈 방. 프로젝트실과 같은 가구만 두고 사람은 없다. 아래쪽 벽의 문이 중앙 회의실로 이어진다. */
export function EmptyRoom({ x, y }: Point) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <RoomFrame width={400} height={156} />
      <RoomShell id="empty" theme={EMPTY_THEME} width={400} height={156} wall_bottom={86} rug={{ y: 122, rx: 118, ry: 23 }}>
        <g transform="translate(28 23) scale(0.72)">
          <OfficeWindow x={0} y={0} sky="#bfe5f5" curtain="#4f8f86">
            <circle cx={52} cy={12} r={6} fill="#fff0a8" />
            <path d="M10,16 q3,-6 8,-3 q6,-3 7,3 h-15 Z" fill="#ffffff" />
            <path d="M0,50 V39 Q20,29 40,38 Q56,31 70,37 V50 Z" fill="#7fb77e" />
          </OfficeWindow>
        </g>
        {/* 풍경 액자, 시계, 벽 선반 */}
        <rect x={100} y={22} width={34} height={25} rx={1.5} fill="#8a5a36" />
        <rect x={103} y={25} width={28} height={19} fill="#fbe3b8" />
        <path d="M103,44 V37 l8,-7 l7,6 l5,-4 l8,7 v5 Z" fill="#6da58f" />
        <circle cx={125} cy={30} r={2.4} fill="#f08a5d" />
        <circle cx={264} cy={34} r={11} fill="#8a5a36" />
        <circle cx={264} cy={34} r={8.8} fill="#fff7e6" />
        <path d="M264,34 V28 M264,34 L268,36" stroke="#3a2a20" strokeWidth={1.4} strokeLinecap="round" />
        <rect x={290} y={46} width={90} height={3.5} rx={1} fill="#8a5a36" />
        <Books x={295} y={46} count={9} height={14} />
        <rect x={342} y={37} width={10} height={9} rx={1} fill="#f0b45f" />
        <path d="M360,46 v-6 h9 v6 Z" fill="#c26b3f" />
        <path d="M364.5,41 q-8,-3 -7,-11 q7,1 7,9 q0,-9 7,-10 q1,8 -7,12 Z" fill="#4f9152" />
        <PendantLamp x={163} />
        <PendantLamp x={237} />

        <g transform="translate(200 111) scale(0.43)">
          <OfficeDesk />
        </g>
        <PottedPlant x={48} y={138} />
        {/* 낮은 수납장 */}
        <g transform="translate(302 84)">
          <ellipse cx={34} cy={29} rx={38} ry={3} fill="#3a2417" opacity={0.28} />
          <rect width={68} height={28} rx={2} fill="#a8743f" />
          <path d="M3,4 h30 v20 h-30 Z M35,4 h30 v20 h-30 Z" fill="#bd8850" stroke="#7b5130" strokeWidth={1.2} />
          <path d="M28,12 v5 M40,12 v5" stroke="#f1cf8f" strokeWidth={2} strokeLinecap="round" />
        </g>
      </RoomShell>
    </g>
  );
}

/** 빈 방 아래쪽 벽과 회의실 안쪽 벽을 잇는 문. 기준점은 회의실 왼쪽 위 모서리다. */
function BackDoor({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      {/* 빈 방 벽이 뚫린 자리 */}
      <rect y={-13} width={36} height={22} fill="#c89a6e" />
      <rect x={-4} y={-15} width={5} height={26} rx={1.5} fill="#7c523a" />
      <rect x={35} y={-15} width={5} height={26} rx={1.5} fill="#7c523a" />
      {/* 열린 문 */}
      <rect x={-4} y={9} width={44} height={69} rx={1.5} fill="#7c523a" />
      <rect y={9} width={36} height={69} fill="#f3d6a6" />
      <path d="M0,78 L7,62 H29 L36,78 Z" fill="#c89a6e" />
      <path d="M0,9 L8,15 V66 L0,78 Z M36,9 L28,15 V66 L36,78 Z" fill="#a5cdc6" stroke="#4f7f77" strokeWidth={1.2} />
      <path d="M6,42 v5 M30,42 v5" stroke="#f0c768" strokeWidth={1.8} strokeLinecap="round" />
      <rect x={-2} y={81} width={40} height={17} rx={3} fill={EMPTY_MAT.fill} />
      <rect x={1} y={83.5} width={34} height={12} rx={2} fill="none" stroke={EMPTY_MAT.line} strokeWidth={1.1} strokeDasharray="4 2.5" />
    </g>
  );
}

type SeatSide = "top" | "left" | "right" | "bottom";

// 방 번호 순서대로 정해진 회의실 자리. 회의실 안쪽 좌표이고, 앉은 캐릭터의 기준점이기도 하다.
export const MEETING_SEATS: (Point & { side: SeatSide })[] = [
  { x: 153, y: 170, side: "top" },
  { x: 254, y: 240, side: "right" },
  { x: 52, y: 240, side: "left" },
  { x: 153, y: 314, side: "bottom" },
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

/** 팔걸이가 둥근 의자. 앉은 캐릭터(children)는 좌석과 앞쪽 팔걸이 사이에 그린다. */
export function LoungeChair({ x, y, color, side, children }: Point & { color: string; side: SeatSide; children?: ReactNode }) {
  const edge = { stroke: "#3a2417", strokeOpacity: 0.32, strokeWidth: 1.3 };
  const seat = <ellipse cx={0} cy={0} rx={21} ry={11.5} fill="#fff1d8" {...edge} />;

  return (
    <g transform={`translate(${x} ${y})${side === "right" ? " scale(-1 1)" : ""}`}>
      <ellipse cx={0} cy={17} rx={31} ry={7} fill="#3a2417" opacity={0.28} />
      {side === "top" && (
        <>
          <path d="M-28,8 V-18 Q-28,-38 0,-38 Q28,-38 28,-18 V8 Q28,16 18,16 H-18 Q-28,16 -28,8 Z" fill={color} {...edge} />
          <path d="M-19,0 V-15 Q-19,-30 0,-30 Q19,-30 19,-15 V0 Z" fill="#ffffff" opacity={0.2} />
          {seat}
          {children}
          <path d="M-29,-8 q0,-6 5,-6 q5,0 5,6 V8 q0,7 -5,7 q-5,0 -5,-7 Z M29,-8 q0,-6 -5,-6 q-5,0 -5,6 V8 q0,7 5,7 q5,0 5,-7 Z" fill={color} {...edge} />
        </>
      )}
      {(side === "left" || side === "right") && (
        <>
          <path d="M-30,10 V-20 Q-30,-36 -19,-36 Q-9,-36 -8,-22 L-7,-12 H18 Q25,-12 25,-6 V8 Q25,16 16,16 H-20 Q-30,16 -30,10 Z" fill={color} {...edge} />
          <path d="M-13,-9 V-20 Q-14,-30 -19,-30 Q-22,-30 -22,-20 V-2 Z" fill="#ffffff" opacity={0.2} />
          {seat}
          {children}
          <path d="M-30,8 Q-30,3 -24,3 H19 Q26,3 26,10 Q26,17 18,17 H-20 Q-30,17 -30,10 Z" fill={color} {...edge} />
        </>
      )}
      {side === "bottom" && (
        <>
          <path d="M-28,-4 q0,-8 6,-8 q5,0 5,6 V8 h-11 Z M28,-4 q0,-8 -6,-8 q-5,0 -5,6 V8 h11 Z" fill={color} {...edge} />
          <g transform="translate(0 -3)">{seat}</g>
          {children}
          <path d="M-28,-2 Q-20,7 0,7 Q20,7 28,-2 V12 Q28,22 0,22 Q-28,22 -28,12 Z" fill={color} {...edge} />
          <path d="M-21,8 Q0,16 21,8" fill="none" stroke="#ffffff" strokeWidth={1.6} strokeLinecap="round" opacity={0.35} />
        </>
      )}
    </g>
  );
}

/** 앉거나 서 있는 사람의 이름표. 이름 앞의 동그라미는 접속 상태 색이다. */
export function NameTag({ x, y, name, presence_color }: Point & { name: string; presence_color: string }) {
  const text_width = getTextWidth(name, 10);
  const width = text_width + 23;
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <rect x={-width / 2} y={-8} width={width} height={16} rx={8} fill="#fffaf0" stroke="#7c523a" strokeWidth={0.8} />
      <circle cx={-width / 2 + 9} cy={0} r={3} fill={presence_color} />
      <text x={5} y={3.6} textAnchor="middle" fontSize={10} fontWeight={700} fill="#3f2a18">
        {name}
      </text>
    </g>
  );
}

/** 회의실 의자 하나. 앉아 있으면 캐릭터와 이름을 보여준다. */
function MeetingChair({ seat, position }: { seat: MeetingSeat; position: Point & { side: SeatSide } }) {
  const { x, y, side } = position;
  // 아래쪽 자리는 이름표가 테이블을 가리지 않게 의자 밑에, 위쪽 자리는 팀 채팅 단추와 겹치지 않게 옆에 둔다.
  const name_x = side === "top" ? x + 56 : x;
  const name_y = { top: y - 40, left: y - 82, right: y - 82, bottom: y + 32 }[side];

  return (
    <ChairButton label="회의실 내 의자로 가기" onSelect={seat.onSelect}>
      <LoungeChair x={x} y={y} color={seat.color} side={side}>
        {seat.seated && (
          <g transform={`scale(${SEATED_SCALE})`}>
            <CharacterFigure character={seat.character} act={seat.act} />
          </g>
        )}
      </LoungeChair>
      {seat.seated && (
        <NameTag x={name_x} y={name_y} name={seat.agent_name} presence_color={seat.presence_color} />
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
      <path d="M-11,-31 h17 l2,9 h-21 Z M-13,22 h21 l-2,9 h-17 Z M-58,-6 h16 l-3,11 h-17 Z M43,-6 h16 l4,11 h-17 Z" fill="#fffdf6" stroke="#c4b79f" strokeWidth={0.8} />
      <path d="M-8,-28 h11 M-9,-25.5 h13 M-9,25 h13 M-8,27.8 h10 M-56,-3 h11 M-57.5,0 h11 M46,-3 h11 M47,0 h11" stroke="#b9c3cf" strokeWidth={1} />
      {[
        [15, -31],
        [-24, 21],
        [-46, 10],
        [40, -17],
      ].map(([cup_x, cup_y]) => (
        <g key={`${cup_x}-${cup_y}`} transform={`translate(${cup_x} ${cup_y})`}>
          <rect width={6.5} height={7.5} rx={1.4} fill="#fffaf0" stroke="#b9ab94" strokeWidth={0.8} />
          <path d="M6.5,1.6 q3.4,2.1 0,4.3" fill="none" stroke="#b9ab94" strokeWidth={1.1} />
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

/** 건물 한가운데의 회의실. 원형 테이블에 네 명이 다이아몬드 꼭짓점 자리로 둘러앉는다. */
export function MeetingRoom({
  x,
  y,
  scale,
  seats,
  onOpenChat,
}: Point & {
  scale: number;
  seats: MeetingSeat[];
  /** 내가 회의실에 앉아 있을 때만 있다. 초록 의자 위에 팀 채팅 단추를 띄운다. */
  onOpenChat?: () => void;
}) {
  // 아래쪽 자리는 테이블보다 앞에 있으므로 나중에 그린다.
  const placed = MEETING_SEATS.map((position, index) => ({ position, seat: seats[index] })).filter(({ seat }) => seat);
  const inFront = placed.filter(({ position }) => position.side === "bottom");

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
          .filter(({ position }) => position.side !== "bottom")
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
