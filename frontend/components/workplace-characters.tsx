import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { Face, Sunglasses, WorkplaceAnimal, type AnimalKey, type CharacterView } from "@/components/office-characters";

export type CharacterKey =
  | "dog"
  | "hamster"
  | "koala"
  | "duck"
  | "otter"
  | "hedgehog"
  | "sheep"
  | "red_panda"
  | "pig"
  | "tiger"
  | AnimalKey
  | "deer";

const EYE = "#4a2c1c";
const BLUSH = "#f79a8e";

/** sunbathing이면 선글라스를 끼고, 머리 뒤로 받친 팔은 따로 그리므로 몸에 붙은 팔을 그리지 않는다. */
type FaceProps = { happy: boolean; sunbathing?: boolean; view?: CharacterView };

/** 눈·볼터치. 모든 캐릭터가 같은 얼굴 비율을 쓴다. 기분이 좋으면 눈웃음을 짓고, 일광욕할 때는 선글라스를 낀다. */
function EyesAndCheeks({ happy, sunbathing, eyeY, eyeX = 21, cheekX = 33 }: FaceProps & { eyeY: number; eyeX?: number; cheekX?: number }) {
  return (
    <>
      {[-1, 1].map((side) => (
        <g key={side}>
          <ellipse cx={side * cheekX} cy={eyeY + 13} rx={8.5} ry={6.5} fill={BLUSH} opacity={happy ? 0.9 : 0.6} />
          {sunbathing ? null : happy ? (
            <path
              d={`M${side * eyeX - 7},${eyeY + 3} Q${side * eyeX},${eyeY - 9} ${side * eyeX + 7},${eyeY + 3}`}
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
      {sunbathing && <Sunglasses x={eyeX} y={eyeY} />}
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

function Dog({ happy, sunbathing, view }: FaceProps) {
  const line = { stroke: "#8f5a30", strokeWidth: 2.2, strokeLinejoin: "round" as const };
  const head = "M0,-154 C34,-154 48,-134 47,-106 C46,-78 26,-66 0,-66 C-26,-66 -46,-78 -47,-106 C-48,-134 -34,-154 0,-154 Z";
  return (
    <>
      <path d="M-46,-4 C-54,-40 -40,-68 0,-70 C40,-68 54,-40 46,-4 Z" fill="#f4c64f" {...line} />
      {!happy && !sunbathing && [-42, 42].map((x) => <ellipse key={x} cx={x} cy={-24} rx={8} ry={19} fill="#fff3df" {...line} />)}
      <path d="M-28,-68 Q0,-50 28,-68 L26,-60 Q0,-44 -26,-60 Z" fill="#dc6b52" {...line} />
      <path d={head} fill="#e5b27c" />
      <Face view={view} clip={{ id: "dog-face", d: head }}>
        <path d="M-9,-153 Q0,-155 9,-153 C10,-128 22,-112 46,-98 C42,-76 24,-66 0,-66 C-24,-66 -42,-76 -46,-98 C-22,-112 -10,-128 -9,-153 Z" fill="#fff3df" />
      </Face>
      <path d={head} fill="none" {...line} />
      {[1, -1].map((side) => (
        <path
          key={side}
          transform={`scale(${side} 1)`}
          d="M27,-150 C44,-156 56,-140 64,-122 C71,-106 62,-94 52,-97 C42,-100 45,-122 27,-150 Z"
          fill="#d99e63"
          {...line}
        />
      ))}
      <Face view={view}>
        <EyesAndCheeks happy={happy} sunbathing={sunbathing} eyeY={-105} />
        <path d="M-7,-98 Q0,-103 7,-98 Q6,-91 0,-90 Q-6,-91 -7,-98 Z" fill={EYE} />
        {happy ? (
          <HappyMouth y={-86} />
        ) : (
          <path d="M-11,-86 Q-5,-80 0,-87 Q5,-80 11,-86 M0,-90 V-87" fill="none" stroke={EYE} strokeWidth={2.2} strokeLinecap="round" />
        )}
      </Face>
      {view !== "back" && <circle cx={0} cy={-58} r={6.5} fill="#f0b93a" {...line} />}
    </>
  );
}

function Hamster({ happy, sunbathing, view }: FaceProps) {
  const line = { stroke: "#9b6331", strokeWidth: 2.2, strokeLinejoin: "round" as const };
  const head = "M0,-149 C28,-149 40,-134 43,-116 C62,-104 58,-68 0,-68 C-58,-68 -62,-104 -43,-116 C-40,-134 -28,-149 0,-149 Z";
  return (
    <>
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <circle cx={34} cy={-139} r={12.5} fill="#eab067" {...line} />
          {view !== "back" && <circle cx={34} cy={-138} r={7} fill="#f6aaa0" />}
        </g>
      ))}
      <path d="M-51,-4 C-60,-40 -48,-68 0,-72 C48,-68 60,-40 51,-4 Z" fill="#f1bd74" {...line} />
      <Face view={view}>
        <path d="M-34,-4 C-42,-40 -30,-68 0,-70 C30,-68 42,-40 34,-4 Z" fill="#fff4e0" />
      </Face>
      <path d={head} fill="#f3bf77" />
      <Face view={view} clip={{ id: "hamster-face", d: head }}>
        <path d="M0,-113 C16,-116 34,-116 46,-112 C60,-100 54,-68 0,-68 C-54,-68 -60,-100 -46,-112 C-34,-116 -16,-116 0,-113 Z" fill="#fff4e0" />
      </Face>
      <path d="M-9,-148 Q0,-151 9,-148 Q8,-131 0,-126 Q-8,-131 -9,-148 Z" fill="#c98a48" />
      <path d={head} fill="none" {...line} />
      <Face view={view}>
        <EyesAndCheeks happy={happy} sunbathing={sunbathing} eyeY={-108} eyeX={19} cheekX={35} />
        <path d="M-4,-102 Q0,-104 4,-102 L0,-98 Z" fill="#ee8078" />
        {happy ? (
          <HappyMouth y={-94} />
        ) : (
          <path d="M-9,-95 Q-4,-90 0,-96 Q4,-90 9,-95" fill="none" stroke={EYE} strokeWidth={2.2} strokeLinecap="round" />
        )}
      </Face>
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          {!happy && !sunbathing && view !== "back" && <path d="M31,-62 Q18,-66 11,-59 Q14,-51 27,-54" fill="#f6aaa0" {...line} />}
          <ellipse cx={46} cy={-15} rx={7} ry={9} fill="#f6aaa0" {...line} />
        </g>
      ))}
    </>
  );
}

function Koala({ happy, sunbathing, view }: FaceProps) {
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
          {view !== "back" && <path d="M44,-136 C50,-146 64,-146 67,-136 C72,-124 62,-110 52,-110 C44,-112 40,-126 44,-136 Z" fill="#fbdcd8" />}
        </g>
      ))}
      <path d="M-46,-4 C-54,-40 -40,-66 0,-70 C40,-66 54,-40 46,-4 Z" fill="#a9adb5" {...line} />
      <Face view={view}>
        <path d="M-24,-50 Q0,-70 24,-50 Q22,-36 0,-36 Q-22,-36 -24,-50 Z" fill="#e4e6ea" />
      </Face>
      <path d="M0,-152 C32,-152 49,-134 49,-108 C49,-80 28,-64 0,-64 C-28,-64 -49,-80 -49,-108 C-49,-134 -32,-152 0,-152 Z" fill="#b3b7bf" {...line} />
      <Face view={view}>
        <ellipse cx={0} cy={-79} rx={15} ry={11.5} fill="#eceef1" />
        <EyesAndCheeks happy={happy} sunbathing={sunbathing} eyeY={-103} eyeX={23} />
        <path d="M0,-112 C8,-112 10,-102 9,-94 C8,-87 4,-85 0,-85 C-4,-85 -8,-87 -9,-94 C-10,-102 -8,-112 0,-112 Z" fill="#3d424b" />
        <ellipse cx={-3} cy={-105} rx={2.4} ry={3.6} fill="#7d838d" />
        {happy ? (
          <HappyMouth y={-82} />
        ) : (
          <path d="M-9,-81 Q-4,-75 0,-81 Q4,-75 9,-81" fill="none" stroke="#3d424b" strokeWidth={2.2} strokeLinecap="round" />
        )}
      </Face>
    </>
  );
}

function Duck({ happy, sunbathing, view }: FaceProps) {
  const line = { stroke: "#b5822b", strokeWidth: 2.2, strokeLinejoin: "round" as const };
  return (
    <>
      <path d="M-46,-4 C-58,-36 -42,-66 0,-70 C42,-66 58,-36 46,-4 Z" fill="#fbdf74" {...line} />
      {!happy && !sunbathing && (
        <path d="M-44,-46 C-56,-32 -54,-16 -42,-10 M44,-46 C56,-32 54,-16 42,-10" fill="none" {...line} strokeLinecap="round" />
      )}
      {[1, -1].map((side) => (
        <path key={side} transform={`scale(${side} 1)`} d="M38,-10 l10,-5 l0,6 l5,2 l-5,5 h-12 Z" fill="#f49a35" {...line} />
      ))}
      <path d="M-12,-150 C-16,-160 -8,-162 -4,-155 C-6,-168 6,-168 4,-156 C10,-164 16,-156 10,-149 Z" fill="#fbdf74" {...line} />
      <path d="M0,-153 C34,-153 50,-132 50,-106 C50,-80 30,-64 0,-64 C-30,-64 -50,-80 -50,-106 C-50,-132 -34,-153 0,-153 Z" fill="#fde07a" {...line} />
      <ellipse cx={-16} cy={-138} rx={13} ry={6} fill="#fff1b0" opacity={0.8} transform="rotate(-20 -16 -138)" />
      <Face view={view}>
        <EyesAndCheeks happy={happy} sunbathing={sunbathing} eyeY={-106} />
        {happy && <path d="M-13,-85 Q0,-88 13,-85 Q10,-70 0,-70 Q-10,-70 -13,-85 Z" fill="#c9562b" {...line} />}
        <path d="M0,-102 C9,-103 11,-97 20,-92 C22,-84 10,-81 0,-81 C-10,-81 -22,-84 -20,-92 C-11,-97 -9,-103 0,-102 Z" fill="#f49a35" {...line} />
        <path d="M-18,-90 Q-8,-93 0,-90 Q8,-93 18,-90" fill="none" stroke="#b5651d" strokeWidth={1.8} strokeLinecap="round" />
      </Face>
      <path d="M-28,-68 Q-14,-60 0,-65 Q14,-60 28,-68 Q22,-51 9,-54 Q2,-56 0,-63 Q-2,-56 -9,-54 Q-22,-51 -28,-68 Z" fill="#ffffff" stroke="#cbb26a" strokeWidth={1.8} />
    </>
  );
}

/** 털뭉치처럼 올록볼록한 타원 외곽선. */
function getWoolPath(cx: number, cy: number, rx: number, ry: number, count: number): string {
  const points = Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2;
    return { x: Math.round(cx + Math.cos(angle) * rx), y: Math.round(cy + Math.sin(angle) * ry) };
  });
  const arcs = points.map(({ x, y }, index) => {
    const next = points[(index + 1) % count];
    const radius = Math.round(Math.hypot(next.x - x, next.y - y) * 0.6);
    return `A${radius},${radius} 0 0 1 ${next.x},${next.y}`;
  });
  return `M${points[0].x},${points[0].y} ${arcs.join(" ")} Z`;
}

/** 왼쪽 아래에서 머리 위를 지나 오른쪽 아래까지 둘러 난 가시 외곽선. */
function getSpikePath(count: number): string {
  const points = Array.from({ length: count * 2 + 1 }, (_, index) => {
    const angle = ((228 - (index / (count * 2)) * 276) * Math.PI) / 180;
    const reach = index % 2 === 0 ? 0.88 : 1.02;
    return `${Math.round(Math.cos(angle) * 68 * reach)},${Math.round(-74 - Math.sin(angle) * 84 * reach)}`;
  });
  return `M-38,-4 L${points.join(" L")} L38,-4 Z`;
}

const SPIKES = getSpikePath(23);
const WOOL_BODY = getWoolPath(0, -39, 47, 34, 13);
const WOOL_HEAD = getWoolPath(0, -108, 42, 38, 13);
const WOOL_BANGS = getWoolPath(0, -130, 27, 7, 9);

function Otter({ happy, sunbathing, view }: FaceProps) {
  const line = { stroke: "#5b3a28", strokeWidth: 2.2, strokeLinejoin: "round" as const };
  const head = "M0,-152 C34,-152 47,-134 50,-108 C53,-80 30,-64 0,-64 C-30,-64 -53,-80 -50,-108 C-47,-134 -34,-152 0,-152 Z";
  return (
    <>
      <path d="M36,-6 C56,-8 64,-24 68,-42 C76,-47 81,-38 78,-26 C73,-6 56,2 36,-2 Z" fill="#8b6650" {...line} />
      <path d="M-46,-4 C-54,-40 -40,-66 0,-70 C40,-66 54,-40 46,-4 Z" fill="#8b6650" {...line} />
      <Face view={view}>
        <path d="M-26,-4 C-32,-36 -24,-64 0,-66 C24,-64 32,-36 26,-4 Z" fill="#f1dcc0" />
      </Face>
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <circle cx={42} cy={-133} r={9.5} fill="#8b6650" {...line} />
          <circle cx={42} cy={-132} r={5} fill="#6d4a37" />
        </g>
      ))}
      <path d="M-9,-150 Q-8,-158 -2,-157 Q2,-163 6,-157 Q12,-158 9,-150 Z" fill="#8b6650" {...line} />
      <path d={head} fill="#96705a" />
      <Face view={view} clip={{ id: "otter-face", d: head }}>
        <path d="M-50,-101 C-36,-106 -20,-102 -11,-107 Q0,-112 11,-107 C20,-102 36,-106 50,-101 C52,-78 30,-64 0,-64 C-30,-64 -52,-78 -50,-101 Z" fill="#f3e0c6" />
      </Face>
      <path d={head} fill="none" {...line} />
      <Face view={view}>
        {[-19, 19].map((x) => (
          <ellipse key={x} cx={x} cy={-128} rx={3.4} ry={2.6} fill="#dcb592" />
        ))}
        <EyesAndCheeks happy={happy} sunbathing={sunbathing} eyeY={-112} />
        <ellipse cx={0} cy={-102} rx={8.5} ry={6} fill={EYE} />
        <ellipse cx={-2.5} cy={-104.5} rx={2.6} ry={1.5} fill="#ffffff" opacity={0.6} />
        {happy ? (
          <HappyMouth y={-91} />
        ) : (
          <path d="M-15,-91 Q-7,-82 0,-91 Q7,-82 15,-91 M0,-96 V-91" fill="none" stroke={EYE} strokeWidth={2.2} strokeLinecap="round" />
        )}
        <path d="M-42,-94 L-60,-98 M-42,-89 L-60,-87 M42,-94 L60,-98 M42,-89 L60,-87" stroke="#5b3a28" strokeWidth={1.5} strokeLinecap="round" />
      </Face>
    </>
  );
}

function Hedgehog({ happy, sunbathing, view }: FaceProps) {
  const line = { stroke: "#5b3a28", strokeWidth: 2.2, strokeLinejoin: "round" as const };
  return (
    <>
      <path d={SPIKES} fill="#8a6450" {...line} />
      <path d="M-30,-143 l4,8 M-14,-149 l2,9 M4,-151 v9 M20,-148 l-3,9 M35,-139 l-5,7 M-58,-84 l8,2 M-59,-62 l8,0 M-55,-40 l8,-3 M58,-84 l-8,2 M59,-62 l-8,0 M55,-40 l-8,-3" stroke="#c9a68c" strokeWidth={2} strokeLinecap="round" />
      <Face view={view}>
        <path d="M-38,-4 C-46,-36 -34,-66 0,-68 C34,-66 46,-36 38,-4 Z" fill="#f6dcb4" {...line} />
      </Face>
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <circle cx={37} cy={-122} r={11} fill="#e6bd92" {...line} />
          {view !== "back" && <circle cx={37} cy={-121} r={6} fill="#f0a796" />}
        </g>
      ))}
      {view !== "back" && (
        <path d="M-45,-98 C-46,-116 -36,-128 -24,-127 L-13,-121 L0,-115 L13,-121 L24,-127 C36,-128 46,-116 45,-98 C46,-76 28,-64 0,-64 C-28,-64 -46,-76 -45,-98 Z" fill="#fbe3bd" {...line} />
      )}
      <Face view={view}>
        <ellipse cx={0} cy={-88} rx={16} ry={12.5} fill="#e7c49c" />
        <EyesAndCheeks happy={happy} sunbathing={sunbathing} eyeY={-102} eyeX={20} cheekX={31} />
        <ellipse cx={0} cy={-96} rx={6} ry={4.6} fill={EYE} />
        {happy ? (
          <HappyMouth y={-88} />
        ) : (
          <path d="M-9,-86 Q-4,-80 0,-87 Q4,-80 9,-86 M0,-92 V-87" fill="none" stroke={EYE} strokeWidth={2.2} strokeLinecap="round" />
        )}
      </Face>
      {!happy && !sunbathing && view !== "back" && [-26, 26].map((x) => <ellipse key={x} cx={x} cy={-56} rx={10} ry={7} fill="#f0cda0" {...line} />)}
    </>
  );
}

function Sheep({ happy, sunbathing, view }: FaceProps) {
  const line = { stroke: "#7a5a44", strokeWidth: 2.2, strokeLinejoin: "round" as const };
  return (
    <>
      <path d={WOOL_BODY} fill="#fbf4e6" {...line} />
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d="M42,-116 C54,-124 68,-120 74,-112 C68,-101 52,-99 42,-105 Z" fill="#fbf4e6" {...line} />
          {view !== "back" && <path d="M50,-113 C58,-116 65,-114 69,-111 C64,-105 56,-104 50,-107 Z" fill="#f3a9a0" />}
        </g>
      ))}
      <path d={WOOL_HEAD} fill="#fffaf0" {...line} />
      <Face view={view}>
        <path d="M0,-128 C24,-128 34,-116 34,-98 C34,-78 20,-67 0,-67 C-20,-67 -34,-78 -34,-98 C-34,-116 -24,-128 0,-128 Z" fill="#fcd8ca" {...line} />
      </Face>
      <path d={WOOL_BANGS} fill="#fffaf0" {...line} />
      <ellipse cx={0} cy={-136} rx={35} ry={10} fill="#fffaf0" />
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d="M34,-146 C44,-158 62,-153 62,-137 C62,-124 46,-120 43,-130 C41,-138 50,-141 52,-135 L46,-137 C44,-141 38,-140 34,-146 Z" fill="#d2ab78" {...line} />
          <path d="M46,-152 l2,7 M56,-149 l-3,6 M61,-138 l-7,1" stroke="#9a7346" strokeWidth={1.6} strokeLinecap="round" />
        </g>
      ))}
      <Face view={view}>
        <EyesAndCheeks happy={happy} sunbathing={sunbathing} eyeY={-101} eyeX={17} cheekX={23} />
        {happy ? (
          <HappyMouth y={-86} />
        ) : (
          <path d="M-8,-81 Q-4,-76 0,-82 Q4,-76 8,-81" fill="none" stroke={EYE} strokeWidth={2.2} strokeLinecap="round" />
        )}
        <path d="M-5,-93 L0,-88 L5,-93 M0,-88 V-83" fill="none" stroke={EYE} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      </Face>
    </>
  );
}

function RedPanda({ happy, sunbathing, view }: FaceProps) {
  const line = { stroke: "#5a2f22", strokeWidth: 2.2, strokeLinejoin: "round" as const };
  const head = "M0,-150 C30,-150 45,-133 50,-112 L57,-97 L50,-92 C46,-74 27,-64 0,-64 C-27,-64 -46,-74 -50,-92 L-57,-97 L-50,-112 C-45,-133 -30,-150 0,-150 Z";
  return (
    <>
      <g fill="none">
        <path d="M44,-16 Q66,-22 72,-52" stroke="#5a2f22" strokeWidth={30} strokeLinecap="round" />
        <path d="M44,-16 Q66,-22 72,-52" stroke="#e0763f" strokeWidth={25.6} strokeLinecap="round" />
        <path d="M44,-16 Q66,-22 72,-52" stroke="#8a4630" strokeWidth={25.6} strokeDasharray="8 9" strokeDashoffset={-6} />
      </g>
      <path d="M-46,-4 C-54,-40 -40,-66 0,-70 C40,-66 54,-40 46,-4 Z" fill="#7a4634" {...line} />
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d="M18,-144 C28,-157 42,-163 53,-159 C59,-146 58,-126 49,-108 Z" fill="#fff6ea" {...line} />
          {view !== "back" && <path d="M31,-141 C37,-149 43,-152 47,-150 C50,-141 49,-130 45,-121 Z" fill="#7a4634" />}
        </g>
      ))}
      <path d={head} fill="#e0763f" />
      <Face view={view} clip={{ id: "red-panda-face", d: head }}>
        {[1, -1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`}>
            <path d="M53,-100 C44,-104 34,-99 33,-88 C32,-79 36,-73 40,-72 C46,-77 50,-85 50,-92 L57,-97 Z" fill="#fff6ea" />
            <path d="M14,-98 C22,-106 34,-101 34,-88 C34,-78 30,-71 23,-67 L10,-74 Z" fill="#a34f31" />
            <ellipse cx={20} cy={-124} rx={7.5} ry={4.8} fill="#fff6ea" transform="rotate(18 20 -124)" />
          </g>
        ))}
        <path d="M0,-98 C14,-98 23,-91 23,-81 C23,-71 13,-65 0,-65 C-13,-65 -23,-71 -23,-81 C-23,-91 -14,-98 0,-98 Z" fill="#fff6ea" />
      </Face>
      <path d={head} fill="none" {...line} />
      <Face view={view}>
        <EyesAndCheeks happy={happy} sunbathing={sunbathing} eyeY={-108} eyeX={20} cheekX={36} />
        <path d="M-7,-94 Q0,-98 7,-94 Q6,-87 0,-86 Q-6,-87 -7,-94 Z" fill={EYE} />
        {happy ? (
          <HappyMouth y={-83} />
        ) : (
          <path d="M-10,-81 Q-5,-75 0,-82 Q5,-75 10,-81 M0,-86 V-82" fill="none" stroke={EYE} strokeWidth={2.2} strokeLinecap="round" />
        )}
      </Face>
    </>
  );
}

function Pig({ happy, sunbathing, view }: FaceProps) {
  const line = { stroke: "#8a4a4c", strokeWidth: 2.2, strokeLinejoin: "round" as const };
  return (
    <>
      <path d="M-46,-4 C-54,-40 -40,-66 0,-70 C40,-66 54,-40 46,-4 Z" fill="#f6a9b4" {...line} />
      {!happy && !sunbathing && [-42, 42].map((x) => <path key={x} d={`M${x - 8},-14 h16 q0,11 -8,11 q-8,0 -8,-11 Z`} fill="#9a6262" {...line} />)}
      <path d="M0,-150 C34,-150 47,-132 48,-106 C49,-78 30,-64 0,-64 C-30,-64 -49,-78 -48,-106 C-47,-132 -34,-150 0,-150 Z" fill="#fbb9c2" {...line} />
      {[1, -1].map((side) => (
        <path
          key={side}
          transform={`scale(${side} 1)`}
          d="M23,-147 C32,-157 50,-156 57,-146 C62,-136 57,-125 48,-119 C39,-122 38,-134 34,-142 C31,-144 27,-145 23,-147 Z"
          fill="#f6a3b0"
          {...line}
        />
      ))}
      <Face view={view}>
        <EyesAndCheeks happy={happy} sunbathing={sunbathing} eyeY={-106} eyeX={22} />
        <ellipse cx={0} cy={-95} rx={15} ry={10.5} fill="#ea8392" {...line} />
        {[-5.5, 5.5].map((x) => (
          <ellipse key={x} cx={x} cy={-95} rx={2.5} ry={4.2} fill="#8a3f4a" />
        ))}
        {happy ? (
          <HappyMouth y={-81} />
        ) : (
          <path d="M-8,-79 Q0,-72 8,-79" fill="none" stroke={EYE} strokeWidth={2.2} strokeLinecap="round" />
        )}
      </Face>
    </>
  );
}

function Tiger({ happy, sunbathing, view }: FaceProps) {
  const line = { stroke: "#5d3b1f", strokeWidth: 2.2, strokeLinejoin: "round" as const };
  const head = "M0,-151 C30,-151 45,-134 49,-112 L56,-95 L49,-90 C45,-73 27,-64 0,-64 C-27,-64 -45,-73 -49,-90 L-56,-95 L-49,-112 C-45,-134 -30,-151 0,-151 Z";
  return (
    <>
      <g fill="none">
        <path d="M42,-10 Q66,-10 64,-32 Q63,-48 76,-50" stroke="#5d3b1f" strokeWidth={16} strokeLinecap="round" />
        <path d="M42,-10 Q66,-10 64,-32 Q63,-48 76,-50" stroke="#f6b83f" strokeWidth={11.6} strokeLinecap="round" />
        <path d="M42,-10 Q66,-10 64,-32 Q63,-48 76,-50" stroke="#5d3b1f" strokeWidth={11.6} strokeDasharray="5 8" strokeDashoffset={-8} />
      </g>
      <path d="M-46,-4 C-54,-40 -40,-66 0,-70 C40,-66 54,-40 46,-4 Z" fill="#f6b83f" {...line} />
      <Face view={view}>
        <path d="M-26,-4 C-32,-36 -24,-64 0,-66 C24,-64 32,-36 26,-4 Z" fill="#fff1d6" />
      </Face>
      <path d="M-48,-34 l12,3 M-49,-20 l12,1 M48,-34 l-12,3 M49,-20 l-12,1" stroke="#5d3b1f" strokeWidth={4} strokeLinecap="round" />
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <circle cx={36} cy={-141} r={14} fill="#5d3b1f" {...line} />
          <circle cx={34} cy={-138} r={9} fill="#fff1d6" />
        </g>
      ))}
      <path d={head} fill="#f8bd45" />
      <Face view={view} clip={{ id: "tiger-face", d: head }}>
        <path d="M-55,-95 C-40,-101 -24,-96 -13,-101 Q0,-106 13,-101 C24,-96 40,-101 55,-95 L49,-90 C45,-73 27,-64 0,-64 C-27,-64 -45,-73 -49,-90 Z" fill="#fff1d6" />
      </Face>
      <path d="M0,-150 V-129 M-14,-144 Q0,-138 14,-144 M-11,-135 Q0,-130 11,-135" fill="none" stroke="#5d3b1f" strokeWidth={4} strokeLinecap="round" />
      <path d="M-48,-111 l12,4 M-51,-100 l12,1 M48,-111 l-12,4 M51,-100 l-12,1" stroke="#5d3b1f" strokeWidth={3.6} strokeLinecap="round" />
      <path d={head} fill="none" {...line} />
      <Face view={view}>
        <path d="M-25,-121 q5,-5 10,-2 M25,-121 q-5,-5 -10,-2" fill="none" stroke="#5d3b1f" strokeWidth={2.6} strokeLinecap="round" />
        <EyesAndCheeks happy={happy} sunbathing={sunbathing} eyeY={-108} />
        <path d="M-8,-97 Q0,-101 8,-97 Q6,-90 0,-88 Q-6,-90 -8,-97 Z" fill="#b8573c" {...line} />
        {happy ? (
          <HappyMouth y={-85} />
        ) : (
          <path d="M-11,-83 Q-5,-76 0,-84 Q5,-76 11,-83 M0,-88 V-84" fill="none" stroke={EYE} strokeWidth={2.2} strokeLinecap="round" />
        )}
      </Face>
    </>
  );
}

function Deer({ happy, sunbathing, view }: FaceProps) {
  const line = { stroke: "#75452a", strokeWidth: 2.2, strokeLinejoin: "round" as const };
  const head = "M0,-154 C28,-154 43,-138 45,-116 C54,-98 50,-66 0,-66 C-50,-66 -54,-98 -45,-116 C-43,-138 -28,-154 0,-154 Z";
  return (
    <>
      <path d="M-46,-4 C-54,-40 -40,-66 0,-70 C40,-66 54,-40 46,-4 Z" fill="#f9d671" {...line} />
      {!happy && !sunbathing && [1, -1].map((side) => <path key={side} transform={`scale(${side} 1)`} d="M31,-46 C40,-36 41,-24 36,-14" fill="none" {...line} strokeLinecap="round" />)}
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d="M34,-4 C32,-16 42,-24 50,-19 C57,-15 56,-4 50,-3 Z" fill="#7a4d33" {...line} />
          <path d="M24,-146 Q25,-160 31,-171 M25,-155 L16,-165" fill="none" stroke="#5a3522" strokeWidth={11} strokeLinecap="round" />
          <path d="M24,-146 Q25,-160 31,-171 M25,-155 L16,-165" fill="none" stroke="#8f6040" strokeWidth={7} strokeLinecap="round" />
          <path d="M36,-140 C45,-154 59,-161 68,-158 C71,-143 61,-127 43,-124 Z" fill="#e39c62" {...line} />
          {view !== "back" && <path d="M44,-138 C50,-147 58,-152 63,-151 C63,-141 56,-132 46,-130 Z" fill="#fde9cf" />}
        </g>
      ))}
      <path d={head} fill="#e9a56c" />
      <Face view={view} clip={{ id: "deer-face", d: head }}>
        <path d="M0,-98 C-5,-112 -10,-127 -25,-128 C-40,-128 -45,-118 -46,-109 C-54,-94 -46,-66 0,-66 C46,-66 54,-94 46,-109 C45,-118 40,-128 25,-128 C10,-127 5,-112 0,-98 Z" fill="#fdebd0" />
      </Face>
      {[[0, -145], [-13, -142], [13, -142], [-7, -135], [7, -135], [0, -128]].map(([x, y]) => (
        <ellipse key={`${x}${y}`} cx={x} cy={y} rx={2.3} ry={3} fill="#fde3bd" />
      ))}
      <path d={head} fill="none" {...line} />
      <Face view={view}>
        <EyesAndCheeks happy={happy} sunbathing={sunbathing} eyeY={-105} eyeX={22} />
        <path d="M-7,-97 Q0,-101 7,-97 Q6,-90 0,-89 Q-6,-90 -7,-97 Z" fill={EYE} />
        {happy ? (
          <HappyMouth y={-86} />
        ) : (
          <path d="M-10,-84 Q-5,-78 0,-85 Q5,-78 10,-84 M0,-89 V-85" fill="none" stroke={EYE} strokeWidth={2.2} strokeLinecap="round" />
        )}
      </Face>
      <path d="M-28,-67 Q-14,-61 0,-65 Q14,-61 28,-67 Q22,-51 9,-54 Q2,-56 0,-63 Q-2,-56 -9,-54 Q-22,-51 -28,-67 Z" fill="#ffffff" {...line} strokeWidth={1.8} />
    </>
  );
}

/** 관리실 캐릭터를 작업장에서도 쓴다. */
function shareOfficeAnimal(animal: AnimalKey) {
  return function SharedAnimal({ happy, sunbathing, view }: FaceProps) {
    return <WorkplaceAnimal animal={animal} happy={happy} sunbathing={sunbathing} view={view} />;
  };
}

const CHARACTERS: Record<CharacterKey, (props: FaceProps) => React.JSX.Element> = {
  dog: Dog,
  hamster: Hamster,
  koala: Koala,
  duck: Duck,
  otter: Otter,
  hedgehog: Hedgehog,
  sheep: Sheep,
  red_panda: RedPanda,
  pig: Pig,
  tiger: Tiger,
  bear: shareOfficeAnimal("bear"),
  squirrel: shareOfficeAnimal("squirrel"),
  rabbit: shareOfficeAnimal("rabbit"),
  cat: shareOfficeAnimal("cat"),
  fox: shareOfficeAnimal("fox"),
  penguin: shareOfficeAnimal("penguin"),
  owl: shareOfficeAnimal("owl"),
  deer: Deer,
};

export const FEET_COLORS: Record<CharacterKey, string> = {
  dog: "#fff3df",
  hamster: "#f6aaa0",
  koala: "#8d929b",
  duck: "#f49a35",
  otter: "#6d4a37",
  hedgehog: "#e6bd92",
  sheep: "#7a5a44",
  red_panda: "#5a2f22",
  pig: "#9a6262",
  tiger: "#fff1d6",
  bear: "#7e5233",
  squirrel: "#8f4a2c",
  rabbit: "#f6a9ae",
  cat: "#e1e2e7",
  fox: "#6a3a26",
  penguin: "#f7b73c",
  owl: "#eda93a",
  deer: "#7a4d33",
};

// 만세하거나 주먹을 뻗을 때 보이는 팔의 색과 외곽선.
export const ARM_COLORS: Record<CharacterKey, { fill: string; line: string }> = {
  dog: { fill: "#fff3df", line: "#8f5a30" },
  hamster: { fill: "#f1bd74", line: "#9b6331" },
  koala: { fill: "#a9adb5", line: "#5d636d" },
  duck: { fill: "#fbdf74", line: "#b5822b" },
  otter: { fill: "#8b6650", line: "#5b3a28" },
  hedgehog: { fill: "#f0cda0", line: "#5b3a28" },
  sheep: { fill: "#fbf4e6", line: "#7a5a44" },
  red_panda: { fill: "#7a4634", line: "#5a2f22" },
  pig: { fill: "#f6a9b4", line: "#8a4a4c" },
  tiger: { fill: "#f6b83f", line: "#5d3b1f" },
  bear: { fill: "#b27d45", line: "#5a2f1a" },
  squirrel: { fill: "#bd6c43", line: "#5f2c18" },
  rabbit: { fill: "#fdf9f1", line: "#7b5138" },
  cat: { fill: "#8d9098", line: "#3e3f47" },
  fox: { fill: "#ea7430", line: "#6b2c14" },
  penguin: { fill: "#454751", line: "#23242b" },
  owl: { fill: "#8b6149", line: "#4d2c1e" },
  deer: { fill: "#f9d671", line: "#75452a" },
};

/** 다른 캐릭터에게 하는 동작. direction은 상대가 있는 쪽(1이면 오른쪽)이다. */
export type CharacterAct = { interaction: "talk" | "tussle"; direction: 1 | -1 };

// 투닥거릴 때 주먹 하나를 뻗었다가 거두는 시간과, 그중 상대에게 닿는 때. 두 주먹을 번갈아 뻗는다.
export const PUNCH_MS = 560;
export const PUNCH_HIT = 0.35;

/** 책상 없이 캐릭터만. 걸어갈 때는 발을 붙인다. 기준점은 몸 아래쪽 가운데다. */
export function CharacterFigure({
  character,
  walking = false,
  cheering = false,
  view = "front",
  act,
}: {
  character: CharacterKey;
  walking?: boolean;
  /** 웃는 얼굴로 두 팔을 번쩍 든다. */
  cheering?: boolean;
  view?: CharacterView;
  act?: CharacterAct;
}) {
  const Character = CHARACTERS[character];
  const arm = ARM_COLORS[character];
  const actRef = useRef<SVGGElement>(null);
  const interaction = act?.interaction;
  const direction = act?.direction ?? 1;

  useEffect(() => {
    if (!interaction || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // 말할 때는 상대 쪽으로 기울며 까딱이고, 투닥거릴 때는 주먹이 닿을 때마다 몸을 앞으로 싣는다.
    const motion = actRef.current?.animate(
      interaction === "talk"
        ? [{ transform: "translateY(0px) rotate(0deg)" }, { transform: `translateY(-5px) rotate(${direction * 6}deg)` }]
        : [
            { transform: `translateX(${direction * -5}px) rotate(${direction * -5}deg)` },
            { transform: `translateX(${direction * 13}px) rotate(${direction * 9}deg)`, offset: PUNCH_HIT * 2 },
            { transform: `translateX(${direction * -5}px) rotate(${direction * -5}deg)` },
          ],
      interaction === "talk"
        ? { duration: 420, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }
        : { duration: PUNCH_MS / 2, iterations: Infinity }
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
      <Character happy={cheering || interaction === "talk"} view={view} />
      {/* 화난 눈썹 */}
      {interaction === "tussle" && (
        <Face view={view}>
          <path d="M-31,-128 L-12,-119 M31,-128 L12,-119" fill="none" stroke={EYE} strokeWidth={5} strokeLinecap="round" />
        </Face>
      )}
    </g>
  );
}

// 귀가 길거나 꼬리가 한쪽으로 큰 캐릭터는 다 보이도록 그림 범위를 달리한다.
const PORTRAIT_BOXES: Partial<Record<CharacterKey, string>> = {
  rabbit: "-102 -202 204 206",
  squirrel: "-64 -176 184 182",
  fox: "-64 -178 190 184",
  deer: "-92 -180 184 184",
};

/** 캐릭터 고르기와 채팅에 넣는 작은 그림. */
export function CharacterPortrait({ character, className }: { character: CharacterKey; className?: string }) {
  return (
    <svg viewBox={PORTRAIT_BOXES[character] ?? "-90 -174 180 180"} className={className} aria-hidden="true">
      <CharacterFigure character={character} />
    </svg>
  );
}

/** 썬베드에 기대 누운 캐릭터. 선글라스를 끼고 두 손을 머리 뒤에 받치고 다리를 꼰다. 기준점과 크기는 썬베드 그림과 같고, 머리가 왼쪽이다. */
export function LyingFigure({ character, act }: { character: CharacterKey; act?: CharacterAct }) {
  const Character = CHARACTERS[character];
  const arm = ARM_COLORS[character];
  // 꼰 다리. 뒤쪽 다리를 먼저 그리고 앞쪽 다리를 그 위에 걸친다.
  const legs = [
    { d: "M10,-36 Q38,-42 68,-13", foot: { x: 74, y: -15, angle: 30 } },
    { d: "M0,-18 Q36,-10 62,-46", foot: { x: 65, y: -53, angle: -8 } },
  ];
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(8 -20) rotate(-30) scale(0.78)">
        {[-1, 1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`} fill="none">
            <path d="M34,-56 L78,-88 L40,-122" stroke={arm.line} strokeWidth={22} />
            <path d="M34,-56 L78,-88 L40,-122" stroke={arm.fill} strokeWidth={17} />
          </g>
        ))}
        <Character happy={act?.interaction === "talk"} sunbathing />
      </g>
      {legs.map(({ d, foot }) => (
        <g key={d}>
          <path d={d} fill="none" stroke={arm.line} strokeWidth={19} />
          <path d={d} fill="none" stroke={arm.fill} strokeWidth={15.5} />
          <ellipse
            rx={8}
            ry={12}
            transform={`translate(${foot.x} ${foot.y}) rotate(${foot.angle})`}
            fill={FEET_COLORS[character]}
            stroke="#5b3f2c"
            strokeWidth={2}
          />
        </g>
      ))}
    </g>
  );
}

/** 의자에 앉아 앞으로 내민 두 다리. 옆모습에 맞춰 오른쪽 아래를 향한다. */
export function SeatedLegs({ character }: { character: CharacterKey }) {
  const { fill, line } = ARM_COLORS[character];
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {["M22,-14 Q42,-14 44,8", "M-2,-8 Q22,-8 24,18"].map((d, index) => (
        <g key={d}>
          <path d={d} fill="none" stroke={line} strokeWidth={24} />
          <path d={d} fill="none" stroke={fill} strokeWidth={19.6} />
          <ellipse cx={index === 0 ? 51 : 31} cy={index === 0 ? 18 : 28} rx={15} ry={8.5} fill={FEET_COLORS[character]} stroke="#5b3f2c" strokeWidth={2} />
        </g>
      ))}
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
  const role = nameplate?.role ?? "";
  const role_size = role.length > 3 ? 17 : onSelectRole ? 18 : 20;
  const role_text_width = getTextWidth(role, role_size);
  const role_width = Math.max(58, role_text_width + (onSelectRole ? 30 : 18));
  // 역할 이름이 길어도 명패가 책상(폭 236)을 넘지 않는 크기까지만 이름을 키운다.
  const name_size = Math.min(name.length <= 3 ? 29 : name.length <= 5 ? 26 : 22.5, (208 - role_width) / getTextWidth(name || " ", 1));
  const name_width = getTextWidth(name, name_size);
  const plate_width = Math.max(156, name_width + role_width + 28);
  const role_x = plate_width / 2 - role_width - 6;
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
            <rect x={-plate_width / 2 + 4} y={22} width={plate_width - role_width - 16} height={43} rx={5} fill="transparent" className={onSelectName && "hover:fill-[#f1e2c6]"} />
            <text x={(role_x - plate_width / 2) / 2} y={43.5 + name_size * 0.36} textAnchor="middle" fontSize={name_size} fontWeight={700} fill="#3f2a18">
              {name}
            </text>
          </ChairButton>
          <ChairButton label={`내 역할 바꾸기 (지금 ${role})`} onSelect={onSelectRole}>
            <rect x={role_x} y={28} width={role_width} height={31} rx={15.5} fill="#304137" />
            <text x={role_x + role_width / 2 - (onSelectRole ? 5 : 0)} y={50} textAnchor="middle" fontSize={role_size} fontWeight={700} fill="#fff4d6">
              {role}
            </text>
            {onSelectRole && <path d={`M${role_x + role_width - 13.5},41 h8 l-4,6 Z`} fill="#fff4d6" />}
          </ChairButton>
        </>
      )}
    </g>
  );
}
