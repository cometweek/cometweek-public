import type { ReactNode } from "react";

export type RoleKey = "DEV" | "DBA" | "AA" | "FE";

/** 화면에 보이는 역할 이름. */
export const ROLE_LABELS: Record<RoleKey, string> = {
  AA: "아키텍트",
  DBA: "DBA",
  DEV: "디벨로퍼",
  FE: "퍼블리셔",
};

type Point = { x: number; y: number };

export type Theme = {
  wall: string;
  wall_stripe: string;
  panel: string;
  trim: string;
  floor: string;
  floor_line: string;
  rug: string;
  rug_line: string;
};

const THEMES: Record<RoleKey, Theme> = {
  DEV: { wall: "#a9c79b", wall_stripe: "#b3cfa6", panel: "#7d9f73", trim: "#5d7d57", floor: "#c79261", floor_line: "#ab7748", rug: "#4f7358", rug_line: "#d9e4b8" },
  DBA: { wall: "#a3c6dc", wall_stripe: "#aed0e4", panel: "#7299b5", trim: "#4f7591", floor: "#c4a07a", floor_line: "#a98460", rug: "#3f6687", rug_line: "#cfe4f0" },
  AA: { wall: "#efc98b", wall_stripe: "#f4d49c", panel: "#c98f54", trim: "#9a6636", floor: "#b98052", floor_line: "#9c673d", rug: "#a8513a", rug_line: "#f7dba6" },
  FE: { wall: "#cbb5e3", wall_stripe: "#d5c1ea", panel: "#9d83bd", trim: "#775d99", floor: "#cfa27a", floor_line: "#b2855d", rug: "#8a5f9e", rug_line: "#f3dcf0" },
};

const BOOK_COLORS = ["#c0504d", "#4f81bd", "#9bbb59", "#f2c14e", "#8064a2", "#e8a87c"];

export function Books({ x, y, count, height = 14 }: Point & { count: number; height?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => {
        const bookHeight = height - ((index * 5) % 4);
        return (
          <rect
            key={index}
            x={x + index * 4.6}
            y={y - bookHeight}
            width={4}
            height={bookHeight}
            rx={0.6}
            fill={BOOK_COLORS[(index + count) % BOOK_COLORS.length]}
          />
        );
      })}
    </>
  );
}

export function PottedPlant({ x, y, leaf = "#4f9152", pot = "#c26b3f" }: Point & { leaf?: string; pot?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={0} cy={0} rx={12} ry={3} fill="#3a2417" opacity={0.3} />
      {[-62, -34, -8, 20, 46, 68].map((angle) => (
        <g key={angle} transform={`translate(0 -14) rotate(${angle})`}>
          <path d="M0,0 C-8,-12 -5,-26 0,-32 C5,-26 8,-12 0,0 Z" fill={leaf} />
          <path d="M0,-2 V-27" stroke="#ffffff" strokeWidth={0.8} opacity={0.35} />
        </g>
      ))}
      <path d="M-10,-16 h20 l-3,16 h-14 Z" fill={pot} />
      <rect x={-11.5} y={-18} width={23} height={5} rx={1.5} fill={pot} />
      <rect x={-11.5} y={-14} width={23} height={1.5} fill="#3a2417" opacity={0.25} />
    </g>
  );
}

/** 커튼이 달린 창문. 바깥 풍경은 children으로 받는다. */
export function OfficeWindow({ x, y, sky, curtain, children }: Point & { sky: string; curtain: string; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-3} y={-3} width={76} height={56} rx={2} fill="#6d4a33" />
      <rect width={70} height={50} fill={sky} />
      {children}
      <path d="M33.5,0 h3 v50 h-3 Z M0,23.5 h70 v3 h-70 Z" fill="#8a6145" />
      <path d="M6,0 h14 l-18,50 h-2 v-34 Z" fill="#ffffff" opacity={0.14} />
      <path d="M-7,-4 h17 C10,18 4,34 -7,46 Z M77,-4 h-17 C60,18 66,34 77,46 Z" fill={curtain} />
      <path d="M-2,-4 C-1,14 -3,28 -6,40 M4,-4 C4,12 1,24 -3,34 M72,-4 C71,14 73,28 76,40 M66,-4 C66,12 69,24 73,34" fill="none" stroke="#3a2417" strokeWidth={0.8} opacity={0.25} />
      <rect x={-10} y={-7} width={90} height={3} rx={1.5} fill="#5b3f2c" />
      <rect x={-6} y={52} width={82} height={4} rx={1} fill="#8a6145" />
    </g>
  );
}

export function PendantLamp({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 14)`}>
      <path d="M-9,14 L-34,96 H34 L9,14 Z" fill="#fff2b8" opacity={0.13} />
      <path d="M0,0 V7" stroke="#3a2a20" strokeWidth={1.4} />
      <path d="M-10,14 Q-9,6 0,6 Q9,6 10,14 Z" fill="#3f4a4a" />
      <ellipse cx={0} cy={14.5} rx={6} ry={2.4} fill="#ffe28a" />
    </g>
  );
}

function ServerRack({ x, y, height = 70 }: Point & { height?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={16} cy={height} rx={19} ry={3} fill="#3a2417" opacity={0.3} />
      <rect width={32} height={height} rx={2} fill="#2c3644" />
      <rect x={2.5} y={3} width={27} height={height - 8} rx={1} fill="#1b232e" />
      {Array.from({ length: Math.floor((height - 10) / 9) }, (_, index) => (
        <g key={index} transform={`translate(4.5 ${5 + index * 9})`}>
          <rect width={23} height={7} rx={1} fill="#3c4a5c" />
          <path d="M2,2.2 h10 M2,4.6 h10" stroke="#1b232e" strokeWidth={1} />
          <circle cx={16} cy={3.5} r={1.2} fill={index % 3 === 1 ? "#fbbf24" : "#34d399"} />
          <circle cx={19.8} cy={3.5} r={1.2} fill={index % 2 ? "#38bdf8" : "#34d399"} />
        </g>
      ))}
    </g>
  );
}

function SideDesk({ x, y, width, children }: Point & { width: number; children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={width / 2} cy={35} rx={width / 2 + 3} ry={3} fill="#3a2417" opacity={0.28} />
      <path d={`M3,4 h5 v31 h-5 Z M${width - 8},4 h5 v31 h-5 Z`} fill="#7b5130" />
      <rect x={width - 25} y={5} width={19} height={24} rx={1} fill="#a8743f" stroke="#7b5130" />
      <path d={`M${width - 25},17 h19 M${width - 18},11 h5 M${width - 18},23 h5`} stroke="#7b5130" strokeWidth={1.4} />
      <rect y={0} width={width} height={6} rx={1.5} fill="#cf985c" />
      {children}
    </g>
  );
}

/** 방 안쪽: 벽지와 판벽, 앞으로 올수록 넓어지는 마루, 러그. wall_bottom은 벽과 바닥이 만나는 높이다. */
export function RoomShell({
  id,
  theme,
  width,
  height,
  wall_bottom,
  rug,
  children,
}: {
  id: string;
  theme: Theme;
  width: number;
  height: number;
  wall_bottom: number;
  /** 러그 중심 높이와 반지름. 없으면 책상 밑에 깐다. */
  rug?: { y: number; rx: number; ry: number };
  children: ReactNode;
}) {
  const inner_width = width - 14;
  const floor_bottom = height - 7;
  const center = width / 2;
  const floor_height = floor_bottom - wall_bottom;
  const panel_count = Math.floor(inner_width / 38);
  const panel_start = 7 + (inner_width - panel_count * 38) / 2 + 4;
  const { y: rug_y, rx: rug_rx, ry: rug_ry } = rug ?? { y: floor_bottom - 33, rx: inner_width * 0.4, ry: 30 };

  return (
    <>
      <defs>
        <pattern id={`workplace-wall-${id}`} width={18} height={18} patternUnits="userSpaceOnUse">
          <rect width={18} height={18} fill={theme.wall} />
          <rect width={9} height={18} fill={theme.wall_stripe} />
        </pattern>
        <clipPath id={`workplace-floor-${id}`}>
          <rect x={7} y={wall_bottom} width={inner_width} height={floor_height} />
        </clipPath>
      </defs>
      <rect x={7} y={9} width={inner_width} height={wall_bottom - 9} fill={`url(#workplace-wall-${id})`} />
      <rect x={7} y={9} width={inner_width} height={5} fill="#fff6e2" />
      <rect x={7} y={14} width={inner_width} height={2} fill="#3a2417" opacity={0.15} />
      <rect x={7} y={wall_bottom - 29} width={inner_width} height={25} fill={theme.panel} />
      <rect x={7} y={wall_bottom - 31} width={inner_width} height={3} fill={theme.trim} />
      {Array.from({ length: panel_count }, (_, index) => (
        <rect key={index} x={panel_start + index * 38} y={wall_bottom - 24} width={30} height={15} rx={1} fill="none" stroke={theme.trim} strokeWidth={1} opacity={0.7} />
      ))}
      <rect x={7} y={wall_bottom - 5} width={inner_width} height={5} fill={theme.trim} />

      <g clipPath={`url(#workplace-floor-${id})`}>
        <rect x={7} y={wall_bottom} width={inner_width} height={floor_height} fill={theme.floor} />
        <path
          d={Array.from({ length: 13 }, (_, index) => index - 6)
            .map((step) => `M${center + step * 32},${wall_bottom} L${center + step * 50},${floor_bottom}`)
            .join(" ")}
          fill="none"
          stroke={theme.floor_line}
          strokeWidth={1.2}
        />
        <path
          d={[0.13, 0.31, 0.56, 0.82].map((ratio) => `M7,${wall_bottom + floor_height * ratio} h${inner_width}`).join(" ")}
          stroke={theme.floor_line}
          strokeWidth={0.8}
          opacity={0.45}
        />
        <rect x={7} y={wall_bottom} width={inner_width} height={7} fill="#3a2417" opacity={0.14} />
        <ellipse cx={center} cy={rug_y} rx={rug_rx} ry={rug_ry} fill={theme.rug} />
        <ellipse cx={center} cy={rug_y} rx={rug_rx - 9} ry={rug_ry - 4.5} fill="none" stroke={theme.rug_line} strokeWidth={1.8} strokeDasharray="7 4" />
      </g>
      {children}
    </>
  );
}

function ProjectShell({ role, children }: { role: RoleKey; children: ReactNode }) {
  return (
    <RoomShell id={role} theme={THEMES[role]} width={356} height={234} wall_bottom={121}>
      {children}
    </RoomShell>
  );
}

export function Sofa({ x, y, color, light, dark }: Point & { color: string; light: string; dark: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={39} cy={49} rx={43} ry={4} fill="#3a2417" opacity={0.28} />
      <path d="M8,45 h5 v5 h-5 Z M65,45 h5 v5 h-5 Z" fill="#6d4a33" />
      <rect x={5} y={0} width={68} height={34} rx={8} fill={color} />
      <rect x={8} y={24} width={31} height={16} rx={4} fill={light} />
      <rect x={39} y={24} width={31} height={16} rx={4} fill={light} />
      <rect x={0} y={14} width={11} height={32} rx={5} fill={dark} />
      <rect x={67} y={14} width={11} height={32} rx={5} fill={dark} />
      <rect x={8} y={38} width={62} height={8} rx={2} fill={dark} />
      <rect x={13} y={10} width={16} height={16} rx={3} fill="#ffe08a" transform="rotate(-10 21 18)" />
      <rect x={49} y={10} width={16} height={16} rx={3} fill="#a9d8ec" transform="rotate(9 57 18)" />
    </g>
  );
}

/** DEV: 야경, 네온사인, 서버랙, 듀얼 모니터 작업대가 있는 개발실 */
function DeveloperOffice() {
  return (
    <ProjectShell role="DEV">
      <OfficeWindow x={23} y={25} sky="#243560" curtain="#5b7d5c">
        <circle cx={56} cy={9} r={4.5} fill="#fff3c4" />
        <path d="M0,50 V30 h9 v-9 h11 v14 h8 V16 h10 v18 h7 V24 h12 v12 h5 V28 h8 v22 Z" fill="#151f3d" />
        {[[12, 26], [16, 31], [31, 21], [34, 28], [31, 35], [49, 30], [53, 36], [4, 36], [65, 34], [15, 41]].map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={2} height={2.6} fill="#ffd978" />
        ))}
      </OfficeWindow>
      <PendantLamp x={118} />
      <PendantLamp x={238} />

      {/* 네온사인 */}
      <rect x={262} y={24} width={74} height={29} rx={4} fill="#1f2b2a" />
      <text x={299} y={44.5} textAnchor="middle" fontSize={18} fontWeight={700} fill="#34f5b0" opacity={0.35} stroke="#34f5b0" strokeWidth={3}>
        {"</>"}
      </text>
      <text x={299} y={44.5} textAnchor="middle" fontSize={18} fontWeight={700} fill="#d5ffef">
        {"</>"}
      </text>

      {/* 서버랙과 선반 */}
      <ServerRack x={17} y={94} height={72} />
      <g>
        <rect x={56} y={121} width={34} height={36} rx={2} fill="#8a5a36" />
        <path d="M59,124 h28 v13 h-28 Z M59,140 h28 v13 h-28 Z" fill="#53331f" />
        <Books x={60} y={137} count={5} height={11} />
        <Books x={60} y={153} count={4} height={10} />
        {/* 커피 머신 */}
        <path d="M62,101 h20 v20 h-20 Z" fill="#3c4650" />
        <path d="M64,108 h16 v10 h-16 Z" fill="#20272e" />
        <rect x={69} y={112} width={6} height={6} rx={1} fill="#fff7e6" />
        <circle cx={78} cy={104.5} r={1.4} fill="#f87171" />
      </g>

      {/* 듀얼 모니터 작업대 */}
      <SideDesk x={266} y={117} width={72}>
        {[3, 37].map((x, monitor) => (
          <g key={x} transform={`translate(${x} -30)`}>
            <path d="M13,22 h6 v6 h4 v2 h-14 v-2 h4 Z" fill="#36414d" />
            <rect width={32} height={23} rx={2} fill="#27313c" />
            <rect x={2} y={2} width={28} height={18} fill="#13202b" />
            <path d="M4,5 h9 M7,8.4 h14 M7,11.8 h8 M4,15.2 h11" stroke={monitor ? "#7dd3fc" : "#86efac"} strokeWidth={1.5} />
            <path d="M15,5 h6 M17,11.8 h7" stroke="#fca5a5" strokeWidth={1.5} />
          </g>
        ))}
        <rect x={18} y={-2} width={24} height={2.5} rx={1} fill="#e5e7eb" />
      </SideDesk>

      {/* 빈백 */}
      <g transform="translate(80 217) scale(0.85)">
        <ellipse cx={0} cy={2} rx={24} ry={4} fill="#3a2417" opacity={0.3} />
        <path d="M-22,0 C-28,-14 -12,-33 2,-31 C17,-29 27,-10 21,0 C14,5 -16,5 -22,0 Z" fill="#e0803f" />
        <path d="M-10,-16 C-4,-10 8,-10 14,-17 M2,-31 C-1,-24 1,-18 4,-13" fill="none" stroke="#b45f27" strokeWidth={1.4} strokeLinecap="round" />
      </g>
      <PottedPlant x={36} y={206} />
    </ProjectShell>
  );
}

/** DBA: ER 다이어그램, 데이터베이스 원통, 서버랙이 있는 데이터실 */
function DatabaseOffice() {
  return (
    <ProjectShell role="DBA">
      {/* ER 다이어그램 액자 */}
      <rect x={20} y={22} width={78} height={54} rx={2} fill="#6d4a33" />
      <rect x={23} y={25} width={72} height={48} fill="#fbfdff" />
      <path d="M48,36 H66 M37,46 V56 M78,46 V54 M52,62 H66" fill="none" stroke="#64829a" strokeWidth={1.4} />
      {[
        [27, 29, "#3b82b5"],
        [66, 29, "#e39a3b"],
        [27, 54, "#52a36c"],
        [66, 53, "#b0639b"],
      ].map(([x, y, color]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <rect width={24} height={17} rx={1} fill="#eef4f9" stroke="#64829a" strokeWidth={0.9} />
          <rect width={24} height={5} rx={1} fill={String(color)} />
          <path d="M3,8.5 h13 M3,11.4 h17 M3,14.2 h10" stroke="#8fa5b7" strokeWidth={1} />
        </g>
      ))}

      <PendantLamp x={118} />
      <PendantLamp x={238} />
      <OfficeWindow x={263} y={25} sky="#a9dcf4" curtain="#4f7fa3">
        <circle cx={13} cy={11} r={6} fill="#fff0a8" />
        <path d="M42,14 q3,-7 9,-3 q7,-3 8,4 h-19 Z M18,20 q3,-5 7,-2 q5,-2 6,3 h-14 Z" fill="#ffffff" />
        <path d="M0,50 V38 Q18,26 36,37 Q54,27 70,36 V50 Z" fill="#7fb77e" />
        <path d="M0,50 V44 Q22,36 44,44 Q58,38 70,43 V50 Z" fill="#5f9e68" />
      </OfficeWindow>

      {/* 정수기 */}
      <g transform="translate(26 88)">
        <ellipse cx={13} cy={74} rx={17} ry={3} fill="#3a2417" opacity={0.3} />
        <path d="M4,22 V6 Q4,0 13,0 Q22,0 22,6 V22 Z" fill="#8fd3f2" />
        <path d="M7,20 V7 Q7,4 10,3.4 V20 Z" fill="#ffffff" opacity={0.55} />
        <rect y={21} width={26} height={53} rx={2.5} fill="#f1f4f7" />
        <rect x={4} y={28} width={18} height={15} rx={1.5} fill="#c4ced8" />
        <path d="M8,31 h3 v4 h-3 Z" fill="#3b82f6" />
        <path d="M15,31 h3 v4 h-3 Z" fill="#ef4444" />
      </g>

      {/* 서류함 위의 데이터베이스 원통 */}
      <g transform="translate(60 118)">
        <ellipse cx={17} cy={42} rx={20} ry={3} fill="#3a2417" opacity={0.28} />
        <rect width={34} height={42} rx={2} fill="#8ea3b5" />
        {[3, 16, 29].map((y) => (
          <g key={y}>
            <rect x={3} y={y} width={28} height={11} rx={1} fill="#a9bccb" stroke="#6f8799" strokeWidth={0.8} />
            <rect x={13} y={y + 4} width={8} height={2.4} rx={1} fill="#566b7c" />
          </g>
        ))}
        {[-7, -14, -21].map((y, index) => (
          <g key={y}>
            <path d={`M6,${y} v5 a11,3.4 0 0 0 22,0 v-5 Z`} fill={["#2f6f9f", "#3b86bd", "#4f9fd6"][index]} />
            <ellipse cx={17} cy={y} rx={11} ry={3.4} fill={["#5b9fcd", "#6fb2de", "#a5d8f5"][index]} />
          </g>
        ))}
      </g>

      {/* 서버랙 두 대 */}
      <ServerRack x={273} y={92} height={72} />
      <ServerRack x={307} y={92} height={72} />

      {/* 유칼립투스 화분 */}
      <g transform="translate(327 216)">
        <ellipse cx={0} cy={0} rx={13} ry={3} fill="#3a2417" opacity={0.3} />
        <path d="M0,-14 C-2,-26 -10,-36 -14,-46 M0,-14 C0,-30 2,-40 1,-54 M0,-14 C3,-26 10,-34 16,-43" fill="none" stroke="#7a6248" strokeWidth={1.6} />
        {[[-14, -46], [-8, -40], [-14, -36], [-4, -30], [1, -54], [-4, -47], [6, -45], [-2, -38], [6, -33], [16, -43], [9, -40], [15, -34], [5, -24], [-6, -22]].map(([x, y]) => (
          <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={4.6} ry={3.5} fill={y % 2 ? "#7fae97" : "#94c0a9"} />
        ))}
        <path d="M-11,-16 h22 l-3,16 h-16 Z" fill="#f4f1ea" />
        <path d="M-10,-11 h20 l-0.7,4 h-18.6 Z" fill="#5b8fb0" />
      </g>
      {/* 백업 상자 */}
      <g transform="translate(262 194)">
        <ellipse cx={17} cy={24} rx={20} ry={3} fill="#3a2417" opacity={0.28} />
        <rect width={34} height={24} rx={1.5} fill="#d6a56b" />
        <path d="M0,0 h34 v6 h-34 Z" fill="#e6bb85" />
        <rect x={3} y={9.5} width={28} height={9.5} rx={1} fill="#fff7e6" />
        <text x={17} y={16.5} textAnchor="middle" fontSize={6} fontWeight={700} fill="#5b3a1c">
          BACKUP
        </text>
      </g>
    </ProjectShell>
  );
}

/** AA: 구조도 화이트보드, 제도대, 건물 모형이 있는 설계실 */
function ArchitectOffice() {
  return (
    <ProjectShell role="AA">
      {/* 구조도 화이트보드 */}
      <rect x={18} y={21} width={84} height={56} rx={2.5} fill="#a9b1ba" />
      <rect x={21} y={24} width={78} height={48} fill="#fdfefe" />
      <path d="M60,35 V41 M60,41 H37 V46 M60,41 V46 M60,41 H83 V46 M37,56 V62 H83 V56 M60,56 V62" fill="none" stroke="#69727c" strokeWidth={1.3} />
      <rect x={48} y={27} width={24} height={9} rx={2} fill="#f0a05a" />
      <rect x={28} y={46} width={18} height={10} rx={2} fill="#6db1d8" />
      <rect x={51} y={46} width={18} height={10} rx={2} fill="#83c08a" />
      <rect x={74} y={46} width={18} height={10} rx={2} fill="#c79bd6" />
      <ellipse cx={60} cy={66} rx={9} ry={3.5} fill="#f3cf63" />
      <rect x={24} y={27} width={10} height={9} fill="#ffe57a" transform="rotate(-5 29 31)" />
      <rect x={85} y={28} width={10} height={9} fill="#ffb3a7" transform="rotate(6 90 32)" />
      <rect x={36} y={75} width={48} height={3.4} rx={1} fill="#7d8790" />
      <path d="M42,75 h9 M54,75 h9" stroke="#d9534f" strokeWidth={2} />

      <PendantLamp x={118} />
      <PendantLamp x={238} />
      <OfficeWindow x={263} y={25} sky="#f8b77a" curtain="#b5563c">
        <rect y={0} width={70} height={18} fill="#f39a77" opacity={0.6} />
        <circle cx={47} cy={30} r={8} fill="#fff0b3" />
        <path d="M0,50 V40 L14,28 L27,39 L42,31 L58,41 L70,34 V50 Z" fill="#a8674f" />
        <path d="M0,50 V45 Q30,38 70,46 V50 Z" fill="#7e4a3a" />
      </OfficeWindow>

      {/* 높은 책장 */}
      <g transform="translate(17 92)">
        <ellipse cx={29} cy={74} rx={32} ry={3} fill="#3a2417" opacity={0.3} />
        <rect width={58} height={74} rx={2} fill="#8a5a36" />
        {[4, 27, 50].map((y) => (
          <rect key={y} x={4} y={y} width={50} height={20} fill="#53331f" />
        ))}
        <Books x={6} y={24} count={7} height={16} />
        <Books x={24} y={47} count={6} height={15} />
        <Books x={6} y={70} count={5} height={16} />
        {/* 해바라기씨 병 */}
        <rect x={42} y={9} width={9} height={15} rx={2} fill="#d9eef0" />
        <path d="M43,15 h7 v8 h-7 Z" fill="#5a4632" />
        <rect x={41.5} y={7} width={10} height={3} rx={1} fill="#d9534f" />
        <circle cx={13} cy={40} r={6.5} fill="#6db1d8" />
        <path d="M9,38 q3,-4 6,-1 q-1,4 -4,3 Z M13,44 q3,-2 5,0 Z" fill="#83c08a" />
        <path d="M34,70 l7,-14 l7,14 Z" fill="none" stroke="#f3cf63" strokeWidth={2} />
      </g>

      {/* 제도대: 청사진과 건물 모형 */}
      <SideDesk x={264} y={122} width={74}>
        <path d="M3,0 L9,-20 H43 L38,0 Z" fill="#2f6ea8" />
        <path d="M11,-4 L15,-16 H24 L21,-4 Z M25,-4 L27,-11 H37 L35,-4 Z M27,-14 H38" fill="none" stroke="#d8ecfb" strokeWidth={1.1} />
        <path d="M46,0 V-22 h9 V0 Z" fill="#fff3dc" />
        <path d="M56,0 V-32 h11 V0 Z" fill="#ffe2b5" />
        <path d="M56,-32 l5.5,-6 l5.5,6 Z" fill="#cf6a4b" />
        {[-28, -21, -14, -7].map((y) => (
          <path key={y} d={`M58.5,${y} h2.4 v3 h-2.4 Z M62.5,${y} h2.4 v3 h-2.4 Z`} fill="#6db1d8" />
        ))}
        <path d="M48.5,-18 h4 v3 h-4 Z M48.5,-12 h4 v3 h-4 Z M48.5,-6 h4 v3 h-4 Z" fill="#6db1d8" />
      </SideDesk>

      {/* 도면 통 */}
      <g transform="translate(306 214)">
        <ellipse cx={0} cy={0} rx={13} ry={3} fill="#3a2417" opacity={0.3} />
        <path d="M-7,-18 l-6,-20 l6,-2 l5,22 Z" fill="#e8f1f8" />
        <path d="M-1,-18 v-27 h6 v27 Z" fill="#4c8cc4" />
        <path d="M4,-18 l7,-18 l5,2 l-6,18 Z" fill="#fff7e6" />
        <path d="M-10,-20 h21 l-2,20 h-17 Z" fill="#a5673a" />
        <path d="M-9.6,-14 h20 M-8.8,-6 h18.4" stroke="#7b4a27" strokeWidth={1.4} />
      </g>
      {/* 해바라기 */}
      <g transform="translate(33 216)">
        <ellipse cx={0} cy={0} rx={12} ry={3} fill="#3a2417" opacity={0.3} />
        <path d="M0,-14 V-36 M0,-22 q-9,-1 -11,-8 q9,-1 11,6 M0,-19 q9,-1 11,-8 q-9,-1 -11,6" fill="#5a9a52" stroke="#4b8444" strokeWidth={2} />
        {Array.from({ length: 10 }, (_, index) => (
          <ellipse key={index} cx={0} cy={-9} rx={3} ry={5.5} fill="#f9c637" transform={`translate(0 -39) rotate(${index * 36})`} />
        ))}
        <circle cx={0} cy={-39} r={6} fill="#6b4323" />
        <path d="M-10,-16 h20 l-3,16 h-14 Z" fill="#cf7a4b" />
      </g>
    </ProjectShell>
  );
}

/** FE: 시안 보드, 컬러칩, 디자인 모니터, 소파가 있는 디자인 스튜디오 */
function FrontendOffice() {
  return (
    <ProjectShell role="FE">
      {/* 화면 시안을 붙인 코르크 보드 */}
      <rect x={18} y={21} width={84} height={56} rx={2.5} fill="#8a5a36" />
      <rect x={21} y={24} width={78} height={50} fill="#d9ad77" />
      <g transform="rotate(-2 38 42)">
        <rect x={25} y={28} width={28} height={21} rx={1} fill="#ffffff" />
        <path d="M25,28 h28 v4 h-28 Z" fill="#7c6fdc" />
        <path d="M28,35 h9 v11 h-9 Z" fill="#d9d4f7" />
        <path d="M40,36 h10 M40,40 h10 M40,44 h6" stroke="#b9b3d9" strokeWidth={1.4} />
      </g>
      <g transform="rotate(3 66 42)">
        <rect x={59} y={28} width={14} height={25} rx={2} fill="#3b3551" />
        <rect x={60.5} y={30.5} width={11} height={20} fill="#fff4fa" />
        <circle cx={66} cy={36} r={3} fill="#f59ab5" />
        <path d="M62.5,42 h7 M62.5,45 h7" stroke="#cdb8d9" strokeWidth={1.3} />
      </g>
      {["#f27a8a", "#f7b955", "#6fc7a5", "#5fa8e6", "#9a7be0"].map((color, index) => (
        <rect key={color} x={26 + index * 6} y={56} width={6} height={13} fill={color} />
      ))}
      <rect x={78} y={29} width={16} height={14} fill="#ffe98a" transform="rotate(5 86 36)" />
      <rect x={78} y={50} width={16} height={14} fill="#a9e3cf" transform="rotate(-4 86 57)" />
      <circle cx={39} cy={28} r={1.6} fill="#e0484d" />
      <circle cx={66} cy={27.5} r={1.6} fill="#3b82f6" />
      <circle cx={86} cy={30} r={1.6} fill="#e0484d" />

      <PendantLamp x={118} />
      <PendantLamp x={238} />
      <OfficeWindow x={263} y={25} sky="#2f3f72" curtain="#e59ab4">
        {[[8, 8], [20, 15], [44, 7], [58, 14], [12, 29], [50, 27], [27, 32], [62, 32], [30, 6]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={1.3} fill="#ffffff" />
        ))}
        <path d="M0,50 V41 Q17,33 35,41 Q52,33 70,41 V50 Z" fill="#eef2fa" />
        <path d="M50,39 l5,-13 l5,13 Z" fill="#3f7a5c" />
      </OfficeWindow>

      {/* 디자인 모니터 작업대 */}
      <SideDesk x={17} y={124} width={72}>
        <path d="M23,-8 h8 l2,8 h-12 Z" fill="#c3c9d2" />
        <rect x={5} y={-39} width={45} height={32} rx={2.5} fill="#e7eaf0" />
        <rect x={7} y={-37} width={41} height={25} fill="#ffffff" />
        <path d="M7,-37 h41 v5 h-41 Z" fill="#9a7be0" />
        <path d="M9,-29 h12 v14 h-12 Z" fill="#f7c4d4" />
        <path d="M24,-29 h10 v6 h-10 Z" fill="#a9e3cf" />
        <path d="M36,-29 h10 v6 h-10 Z" fill="#ffe08a" />
        <path d="M24,-20 h22 M24,-16.5 h15" stroke="#c9c3dd" strokeWidth={1.6} />
        <path d="M57,0 v-10 h9 v10 Z" fill="#f59ab5" />
        <path d="M59,-10 l-2,-9 M61.5,-10 v-11 M64,-10 l3,-8" stroke="#f3b13f" strokeWidth={1.8} strokeLinecap="round" />
      </SideDesk>

      {/* 소파 */}
      <Sofa x={262} y={112} color="#e58ba8" light="#f3a9c0" dark="#d97797" />

      {/* 뼈다귀 방석 */}
      <g transform="translate(314 208)">
        <ellipse cx={0} cy={3} rx={26} ry={8} fill="#3a2417" opacity={0.25} />
        <ellipse cx={0} cy={0} rx={25} ry={9} fill="#7c62a3" />
        <ellipse cx={0} cy={-2} rx={19} ry={6} fill="#e9dcf5" />
        <path d="M-8,-4 h16 a2.6,2.6 0 1 1 2,2.4 a2.6,2.6 0 1 1 -2,2 h-16 a2.6,2.6 0 1 1 -2,-2 a2.6,2.6 0 1 1 2,-2.4 Z" fill="#ffffff" stroke="#c9b8a0" strokeWidth={0.8} />
      </g>
      <PottedPlant x={40} y={216} leaf="#5aa06a" pot="#f1e4f7" />
    </ProjectShell>
  );
}

const OFFICES: Record<RoleKey, () => React.JSX.Element> = {
  DEV: DeveloperOffice,
  DBA: DatabaseOffice,
  AA: ArchitectOffice,
  FE: FrontendOffice,
};

/** 역할마다 다른 개인 사무실 내부. 방 안쪽 좌표(7,9)~(349,227)를 채운다. */
export function PersonalOffice({ role }: { role: RoleKey }) {
  const Office = OFFICES[role];
  return <Office />;
}

export function getRugColors(role: RoleKey): { fill: string; line: string } {
  return { fill: THEMES[role].rug, line: THEMES[role].rug_line };
}
