import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";

export type CharacterKey = "dog" | "hamster" | "koala" | "duck";

const EYE = "#4a2c1c";
const BLUSH = "#f79a8e";

type FaceProps = { happy: boolean; asleep?: boolean };

/** 눈·볼터치. 네 캐릭터가 같은 얼굴 비율을 쓴다. 기분이 좋으면 눈웃음을 짓고, 자면 눈을 감는다. */
function EyesAndCheeks({ happy, asleep = false, eyeY, eyeX = 21, cheekX = 33 }: FaceProps & { eyeY: number; eyeX?: number; cheekX?: number }) {
  return (
    <>
      {[-1, 1].map((side) => (
        <g key={side}>
          <ellipse cx={side * cheekX} cy={eyeY + 13} rx={8.5} ry={6.5} fill={BLUSH} opacity={happy ? 0.9 : 0.6} />
          {happy || asleep ? (
            <path
              d={`M${side * eyeX - 7},${eyeY + (happy ? 3 : 0)} Q${side * eyeX},${eyeY + (happy ? -9 : 8)} ${side * eyeX + 7},${eyeY + (happy ? 3 : 0)}`}
              fill="none"
              stroke={EYE}
              strokeWidth={3.4}
              strokeLinecap="round"
            />
          ) : (
            <>
              <ellipse cx={side * eyeX} cy={eyeY} rx={5} ry={6.2} fill={EYE} />
              <circle cx={side * eyeX - 1.5} cy={eyeY - 2.4} r={1.9} fill="#ffffff" />
            </>
          )}
        </g>
      ))}
    </>
  );
}

/** 활짝 벌린 입. */
function HappyMouth({ y }: { y: number }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <path d="M-10,0 Q0,3 10,0 Q9,14 0,14 Q-9,14 -10,0 Z" fill="#8f3b34" stroke={EYE} strokeWidth={2} strokeLinejoin="round" />
      <path d="M-5.5,10.5 Q0,6 5.5,10.5 Q3,13 0,13 Q-3,13 -5.5,10.5 Z" fill="#f28b8b" />
    </g>
  );
}

function Dog({ happy, asleep }: FaceProps) {
  const line = { stroke: "#8f5a30", strokeWidth: 2.2, strokeLinejoin: "round" as const };
  return (
    <>
      <path d="M-46,-4 C-54,-40 -40,-68 0,-70 C40,-68 54,-40 46,-4 Z" fill="#f4c64f" {...line} />
      {!happy && [-42, 42].map((x) => <ellipse key={x} cx={x} cy={-24} rx={8} ry={19} fill="#fff3df" {...line} />)}
      <path d="M-28,-68 Q0,-50 28,-68 L26,-60 Q0,-44 -26,-60 Z" fill="#dc6b52" {...line} />
      <path d="M0,-154 C34,-154 48,-134 47,-106 C46,-78 26,-66 0,-66 C-26,-66 -46,-78 -47,-106 C-48,-134 -34,-154 0,-154 Z" fill="#e5b27c" />
      <path d="M-9,-153 Q0,-155 9,-153 C10,-128 22,-112 46,-98 C42,-76 24,-66 0,-66 C-24,-66 -42,-76 -46,-98 C-22,-112 -10,-128 -9,-153 Z" fill="#fff3df" />
      <path d="M0,-154 C34,-154 48,-134 47,-106 C46,-78 26,-66 0,-66 C-26,-66 -46,-78 -47,-106 C-48,-134 -34,-154 0,-154 Z" fill="none" {...line} />
      {[1, -1].map((side) => (
        <path
          key={side}
          transform={`scale(${side} 1)`}
          d="M27,-150 C44,-156 56,-140 64,-122 C71,-106 62,-94 52,-97 C42,-100 45,-122 27,-150 Z"
          fill="#d99e63"
          {...line}
        />
      ))}
      <EyesAndCheeks happy={happy} asleep={asleep} eyeY={-105} />
      <path d="M-7,-98 Q0,-103 7,-98 Q6,-91 0,-90 Q-6,-91 -7,-98 Z" fill={EYE} />
      {happy ? (
        <HappyMouth y={-86} />
      ) : (
        <path d="M-11,-86 Q-5,-80 0,-87 Q5,-80 11,-86 M0,-90 V-87" fill="none" stroke={EYE} strokeWidth={2.2} strokeLinecap="round" />
      )}
      <circle cx={0} cy={-58} r={6.5} fill="#f0b93a" {...line} />
    </>
  );
}

function Hamster({ happy, asleep }: FaceProps) {
  const line = { stroke: "#9b6331", strokeWidth: 2.2, strokeLinejoin: "round" as const };
  return (
    <>
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <circle cx={34} cy={-139} r={12.5} fill="#eab067" {...line} />
          <circle cx={34} cy={-138} r={7} fill="#f6aaa0" />
        </g>
      ))}
      <path d="M-51,-4 C-60,-40 -48,-68 0,-72 C48,-68 60,-40 51,-4 Z" fill="#f1bd74" {...line} />
      <path d="M-34,-4 C-42,-40 -30,-68 0,-70 C30,-68 42,-40 34,-4 Z" fill="#fff4e0" />
      <path d="M0,-149 C28,-149 40,-134 43,-116 C62,-104 58,-68 0,-68 C-58,-68 -62,-104 -43,-116 C-40,-134 -28,-149 0,-149 Z" fill="#f3bf77" />
      <path d="M0,-113 C16,-116 34,-116 46,-112 C60,-100 54,-68 0,-68 C-54,-68 -60,-100 -46,-112 C-34,-116 -16,-116 0,-113 Z" fill="#fff4e0" />
      <path d="M-9,-148 Q0,-151 9,-148 Q8,-131 0,-126 Q-8,-131 -9,-148 Z" fill="#c98a48" />
      <path d="M0,-149 C28,-149 40,-134 43,-116 C62,-104 58,-68 0,-68 C-58,-68 -62,-104 -43,-116 C-40,-134 -28,-149 0,-149 Z" fill="none" {...line} />
      <EyesAndCheeks happy={happy} asleep={asleep} eyeY={-108} eyeX={19} cheekX={35} />
      <path d="M-4,-102 Q0,-104 4,-102 L0,-98 Z" fill="#ee8078" />
      {happy ? (
        <HappyMouth y={-94} />
      ) : (
        <path d="M-9,-95 Q-4,-90 0,-96 Q4,-90 9,-95" fill="none" stroke={EYE} strokeWidth={2.2} strokeLinecap="round" />
      )}
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          {!happy && <path d="M31,-62 Q18,-66 11,-59 Q14,-51 27,-54" fill="#f6aaa0" {...line} />}
          <ellipse cx={46} cy={-15} rx={7} ry={9} fill="#f6aaa0" {...line} />
        </g>
      ))}
    </>
  );
}

function Koala({ happy, asleep }: FaceProps) {
  const line = { stroke: "#5d636d", strokeWidth: 2.2, strokeLinejoin: "round" as const };
  return (
    <>
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path
            d="M34,-142 C40,-158 66,-160 74,-146 C84,-140 82,-126 77,-120 C78,-108 66,-98 56,-100 C48,-96 40,-100 38,-106 Z"
            fill="#a9adb5"
            {...line}
          />
          <path d="M44,-136 C50,-146 64,-146 67,-136 C72,-124 62,-110 52,-110 C44,-112 40,-126 44,-136 Z" fill="#fbdcd8" />
        </g>
      ))}
      <path d="M-46,-4 C-54,-40 -40,-66 0,-70 C40,-66 54,-40 46,-4 Z" fill="#a9adb5" {...line} />
      <path d="M-24,-50 Q0,-70 24,-50 Q22,-36 0,-36 Q-22,-36 -24,-50 Z" fill="#e4e6ea" />
      <path d="M0,-152 C32,-152 49,-134 49,-108 C49,-80 28,-64 0,-64 C-28,-64 -49,-80 -49,-108 C-49,-134 -32,-152 0,-152 Z" fill="#b3b7bf" {...line} />
      <ellipse cx={0} cy={-79} rx={15} ry={11.5} fill="#eceef1" />
      <EyesAndCheeks happy={happy} asleep={asleep} eyeY={-103} eyeX={23} />
      <path d="M0,-112 C8,-112 10,-102 9,-94 C8,-87 4,-85 0,-85 C-4,-85 -8,-87 -9,-94 C-10,-102 -8,-112 0,-112 Z" fill="#3d424b" />
      <ellipse cx={-3} cy={-105} rx={2.4} ry={3.6} fill="#7d838d" />
      {happy ? (
        <HappyMouth y={-82} />
      ) : (
        <path d="M-9,-81 Q-4,-75 0,-81 Q4,-75 9,-81" fill="none" stroke="#3d424b" strokeWidth={2.2} strokeLinecap="round" />
      )}
    </>
  );
}

function Duck({ happy, asleep }: FaceProps) {
  const line = { stroke: "#b5822b", strokeWidth: 2.2, strokeLinejoin: "round" as const };
  return (
    <>
      <path d="M-46,-4 C-58,-36 -42,-66 0,-70 C42,-66 58,-36 46,-4 Z" fill="#fbdf74" {...line} />
      {!happy && (
        <path d="M-44,-46 C-56,-32 -54,-16 -42,-10 M44,-46 C56,-32 54,-16 42,-10" fill="none" {...line} strokeLinecap="round" />
      )}
      {[1, -1].map((side) => (
        <path key={side} transform={`scale(${side} 1)`} d="M38,-10 l10,-5 l0,6 l5,2 l-5,5 h-12 Z" fill="#f49a35" {...line} />
      ))}
      <path d="M-12,-150 C-16,-160 -8,-162 -4,-155 C-6,-168 6,-168 4,-156 C10,-164 16,-156 10,-149 Z" fill="#fbdf74" {...line} />
      <path d="M0,-153 C34,-153 50,-132 50,-106 C50,-80 30,-64 0,-64 C-30,-64 -50,-80 -50,-106 C-50,-132 -34,-153 0,-153 Z" fill="#fde07a" {...line} />
      <ellipse cx={-16} cy={-138} rx={13} ry={6} fill="#fff1b0" opacity={0.8} transform="rotate(-20 -16 -138)" />
      <EyesAndCheeks happy={happy} asleep={asleep} eyeY={-106} />
      {happy && <path d="M-13,-85 Q0,-88 13,-85 Q10,-70 0,-70 Q-10,-70 -13,-85 Z" fill="#c9562b" {...line} />}
      <path d="M0,-102 C9,-103 11,-97 20,-92 C22,-84 10,-81 0,-81 C-10,-81 -22,-84 -20,-92 C-11,-97 -9,-103 0,-102 Z" fill="#f49a35" {...line} />
      <path d="M-18,-90 Q-8,-93 0,-90 Q8,-93 18,-90" fill="none" stroke="#b5651d" strokeWidth={1.8} strokeLinecap="round" />
      <path d="M-28,-68 Q-14,-60 0,-65 Q14,-60 28,-68 Q22,-51 9,-54 Q2,-56 0,-63 Q-2,-56 -9,-54 Q-22,-51 -28,-68 Z" fill="#ffffff" stroke="#cbb26a" strokeWidth={1.8} />
    </>
  );
}

const CHARACTERS: Record<CharacterKey, (props: FaceProps) => React.JSX.Element> = {
  dog: Dog,
  hamster: Hamster,
  koala: Koala,
  duck: Duck,
};

export const FEET_COLORS: Record<CharacterKey, string> = {
  dog: "#fff3df",
  hamster: "#f6aaa0",
  koala: "#8d929b",
  duck: "#f49a35",
};

// 만세할 때 들어 올리는 팔의 색과 외곽선.
const ARM_COLORS: Record<CharacterKey, { fill: string; line: string }> = {
  dog: { fill: "#fff3df", line: "#8f5a30" },
  hamster: { fill: "#f1bd74", line: "#9b6331" },
  koala: { fill: "#a9adb5", line: "#5d636d" },
  duck: { fill: "#fbdf74", line: "#b5822b" },
};

/** 다른 캐릭터에게 하는 동작. direction은 상대가 있는 쪽(1이면 오른쪽)이다. */
export type CharacterAct = { interaction: "talk" | "tussle"; direction: 1 | -1 };

/** 책상 없이 캐릭터만. 걸어갈 때는 발을 붙인다. 기준점은 몸 아래쪽 가운데다. */
export function CharacterFigure({
  character,
  walking = false,
  cheering = false,
  act,
}: {
  character: CharacterKey;
  walking?: boolean;
  /** 웃는 얼굴로 두 팔을 번쩍 든다. */
  cheering?: boolean;
  act?: CharacterAct;
}) {
  const Character = CHARACTERS[character];
  const arm = ARM_COLORS[character];
  const actRef = useRef<SVGGElement>(null);
  const interaction = act?.interaction;
  const direction = act?.direction ?? 1;

  useEffect(() => {
    if (!interaction || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // 말할 때는 상대 쪽으로 기울며 까딱이고, 투닥거릴 때는 빠르게 부딪친다.
    const motion = actRef.current?.animate(
      interaction === "talk"
        ? [{ transform: "translateY(0px) rotate(0deg)" }, { transform: `translateY(-5px) rotate(${direction * 6}deg)` }]
        : [
            { transform: `translateX(${direction * -8}px) rotate(${direction * -7}deg)` },
            { transform: `translateX(${direction * 18}px) rotate(${direction * 10}deg)` },
          ],
      { duration: interaction === "talk" ? 420 : 150, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }
    );
    return () => motion?.cancel();
  }, [interaction, direction]);

  return (
    <g ref={actRef}>
      {walking &&
        [-19, 19].map((x) => (
          <ellipse key={x} cx={x} cy={-3} rx={14} ry={7.5} fill={FEET_COLORS[character]} stroke="#5b3f2c" strokeWidth={2} />
        ))}
      {cheering &&
        [-1, 1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`} strokeLinecap="round" fill="none">
            <path d="M34,-48 Q62,-62 73,-104" stroke={arm.line} strokeWidth={22} />
            <path d="M34,-48 Q62,-62 73,-104" stroke={arm.fill} strokeWidth={17.6} />
          </g>
        ))}
      <Character happy={cheering || interaction === "talk"} />
    </g>
  );
}

/** 머리를 위로, 발을 앞으로 뻗고 똑바로 누워 자는 캐릭터. 기준점은 발끝이고, 바닥에 누운 만큼 납작하게 그린다. */
export function LyingFigure({ character, act }: { character: CharacterKey; act?: CharacterAct }) {
  const Character = CHARACTERS[character];
  const arm = ARM_COLORS[character];
  return (
    <g transform="scale(0.68 0.49)">
      <rect x={-48} y={-140} width={110} height={142} rx={34} fill="#3a2417" opacity={0.22} />
      <rect x={-72} y={-218} width={144} height={92} rx={24} fill="#fffaf0" stroke="#b9a58a" strokeWidth={2.4} />
      <g transform="translate(0 -62)">
        {[-20, 20].map((x) => (
          <g key={x}>
            <path d={`M${x},-14 V46`} stroke={arm.line} strokeWidth={28} strokeLinecap="round" />
            <path d={`M${x},-14 V46`} stroke={arm.fill} strokeWidth={23.6} strokeLinecap="round" />
            {/* 이쪽을 향한 발바닥 */}
            <ellipse cx={x * 1.1} cy={44} rx={16} ry={20} fill={FEET_COLORS[character]} stroke="#5b3f2c" strokeWidth={2.4} />
            <ellipse cx={x * 1.1} cy={50} rx={7.5} ry={8} fill="#5b3f2c" opacity={0.28} />
            {[-8, 0, 8].map((toe) => (
              <circle key={toe} cx={x * 1.1 + toe} cy={toe === 0 ? 32 : 35} r={3} fill="#5b3f2c" opacity={0.28} />
            ))}
          </g>
        ))}
        {[-1, 1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`} strokeLinecap="round" fill="none">
            <path d="M42,-50 Q56,-32 56,-8" stroke={arm.line} strokeWidth={20} />
            <path d="M42,-50 Q56,-32 56,-8" stroke={arm.fill} strokeWidth={15.6} />
          </g>
        ))}
        <Character happy={act?.interaction === "talk"} asleep />
      </g>
    </g>
  );
}

/** 의자를 그대로 단추로 만든다. onSelect가 없으면(남의 의자) 그림만 그린다. */
export function ChairButton({ label, onSelect, children }: { label: string; onSelect?: () => void; children: ReactNode }) {
  if (!onSelect) return <g>{children}</g>;

  function handleKeyDown(event: KeyboardEvent<SVGGElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect?.();
    }
  }

  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={onSelect}
      onKeyDown={handleKeyDown}
      className="cursor-pointer outline-none focus-visible:opacity-70"
    >
      {children}
    </g>
  );
}

/** 글자 폭 어림값. 한글은 한 칸, 영문과 숫자는 약 0.6칸이다. */
export function getTextWidth(text: string, size: number): number {
  return Array.from(text).reduce((sum, letter) => sum + (letter.charCodeAt(0) < 256 ? 0.6 : 0.95), 0) * size;
}

/** 의자와 책상. 캐릭터를 주면 앉아서 노트북으로 일하고, 명패를 주면 책상 앞에 붙인다. 기준점은 책상 윗면 가운데다. */
export function OfficeDesk({
  character,
  dimmed = false,
  act,
  nameplate,
  chair_label = "프로젝트실 내 의자로 가기",
  onSelectChair,
  onSelectName,
  onSelectRole,
}: {
  character?: CharacterKey;
  /** 미접속이면 캐릭터를 흐리게 보여준다. */
  dimmed?: boolean;
  act?: CharacterAct;
  nameplate?: { agent_name: string; role: string };
  chair_label?: string;
  /** 의자를 누르면 이 자리로 온다. 앉을 수 없으면 없다. */
  onSelectChair?: () => void;
  /** 내 책상에만 있다. 명패의 이름을 누르면 이름을 고친다. */
  onSelectName?: () => void;
  /** 내 책상에만 있다. 명패의 역할을 누르면 역할을 고른다. */
  onSelectRole?: () => void;
}) {
  // 긴 이름은 글자를 줄이고 명패를 넓혀서 다 보여준다.
  const name = nameplate?.agent_name ?? "";
  const name_size = name.length <= 3 ? 29 : name.length <= 5 ? 26 : 22.5;
  const name_width = getTextWidth(name, name_size);
  const plate_width = Math.max(156, name_width + 86);
  const role_x = plate_width / 2 - 64;
  return (
    <g>
      <ellipse cx={0} cy={74} rx={134} ry={13} fill="#3a2417" opacity={0.28} />

      {/* 의자 */}
      <ChairButton label={chair_label} onSelect={onSelectChair}>
        <rect x={-60} y={-166} width={120} height={150} rx={30} fill="#e9cfa6" stroke="#a37d51" strokeWidth={2.2} />
        <rect x={-50} y={-156} width={100} height={130} rx={23} fill="#f3dfbf" />
        {character && (
          <g opacity={dimmed ? 0.42 : 1}>
            <CharacterFigure character={character} act={act} />
          </g>
        )}
      </ChairButton>

      {/* 책상 */}
      <path d="M-108,-8 L108,-8 L118,14 L-118,14 Z" fill="#dfab70" />
      <path d="M-108,-8 L108,-8 L109,-5 L-109,-5 Z" fill="#f0c48e" />
      <rect x={-118} y={14} width={236} height={58} rx={4} fill="#b57e48" />
      <rect x={-118} y={14} width={236} height={5} fill="#8d5c2f" opacity={0.45} />
      {[-112, 70].map((x) => (
        <g key={x}>
          <rect x={x} y={25} width={42} height={38} rx={4} fill="#bd8850" stroke="#8d5c2f" strokeWidth={2} />
          <rect x={x + 13} y={41} width={16} height={4} rx={2} fill="#f1cf8f" />
        </g>
      ))}

      {/* 노트북 뒷면 */}
      <rect x={-41} y={-55} width={82} height={49} rx={5} fill="#dde2eb" stroke="#8b96a8" strokeWidth={2} />
      <path d="M-39,-53 h40 l-30,45 h-10 Z" fill="#ffffff" opacity={0.35} />
      <circle cx={0} cy={-30} r={5.5} fill="#aab4c3" />
      <rect x={-47} y={-8} width={94} height={5} rx={2.5} fill="#8b96a8" />

      {/* 서류 더미와 김이 나는 머그컵 */}
      <rect x={-101} y={-15} width={44} height={6} rx={1} fill="#f5efe2" stroke="#c4b79f" />
      <rect x={-98} y={-21} width={42} height={6} rx={1} fill="#fffdf6" stroke="#c4b79f" />
      <rect x={67} y={-32} width={20} height={24} rx={3} fill="#fbf7ef" stroke="#b9ab94" strokeWidth={1.5} />
      <path d="M87,-27 Q97,-21 87,-14" fill="none" stroke="#b9ab94" strokeWidth={3} />
      <path d="M73,-37 q-4,-5 0,-9 t0,-9 M81,-37 q-4,-5 0,-9 t0,-9" fill="none" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" opacity={0.6} />

      {/* 명패: 이름과 역할 */}
      {nameplate && (
        <>
          <rect x={-plate_width / 2} y={18} width={plate_width} height={51} rx={6} fill="#fff7e6" stroke="#8d5c2f" strokeWidth={1.8} />
          <ChairButton label={`내 에이전트 이름 바꾸기 (지금 ${name})`} onSelect={onSelectName}>
            <rect x={-plate_width / 2 + 4} y={22} width={plate_width - 74} height={43} rx={5} fill="transparent" className={onSelectName && "hover:fill-[#f1e2c6]"} />
            <text x={(role_x - plate_width / 2) / 2} y={43.5 + name_size * 0.36} textAnchor="middle" fontSize={name_size} fontWeight={700} fill="#3f2a18">
              {name}
            </text>
          </ChairButton>
          <ChairButton label={`내 역할 바꾸기 (지금 ${nameplate.role})`} onSelect={onSelectRole}>
            <rect x={role_x} y={28} width={58} height={31} rx={15.5} fill="#304137" />
            <text x={role_x + (onSelectRole ? 24 : 29)} y={50} textAnchor="middle" fontSize={onSelectRole ? 18 : 20} fontWeight={700} fill="#fff4d6">
              {nameplate.role}
            </text>
            {onSelectRole && <path d={`M${role_x + 44.5},41 h8 l-4,6 Z`} fill="#fff4d6" />}
          </ChairButton>
        </>
      )}
    </g>
  );
}
