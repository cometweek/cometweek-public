import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { ARM_COLORS, ChairButton, getTextWidth, PUNCH_HIT, PUNCH_MS, type CharacterKey } from "@/components/workplace-characters";
import { PLAN, type EmoteKey, type InteractionKey, type Step } from "@/components/workplace-paths";

type Point = { x: number; y: number };

const EMOTES: { emote: EmoteKey; emoji: string; label: string }[] = [
  { emote: "happy", emoji: "😊", label: "기쁨" },
  { emote: "laugh", emoji: "😂", label: "웃김" },
  { emote: "surprise", emoji: "😮", label: "놀람" },
  { emote: "sad", emoji: "😢", label: "슬픔" },
  { emote: "angry", emoji: "😡", label: "화남" },
  { emote: "love", emoji: "❤️", label: "사랑" },
];
const INTERACTIONS: { interaction: InteractionKey; emoji: string; label: string }[] = [
  { interaction: "talk", emoji: "💬", label: "말 걸기" },
  { interaction: "tussle", emoji: "🥊", label: "투닥거리기" },
];

const FIGURE_HEIGHT = 158;
const getHeadY = (step: Step) => step.y - FIGURE_HEIGHT * step.scale;
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** 바깥을 누르거나 Esc를 누르면 닫는다. */
export function useDismiss<T extends Element>(onClose: () => void) {
  const ref = useRef<T>(null);
  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !ref.current?.contains(event.target)) onClose();
    }
    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);
  return ref;
}

// 이만큼 움직이기 전까지는 끌기가 아니라 누르기로 본다. (화면 픽셀)
const DRAG_THRESHOLD = 6;

/** 내 캐릭터 위에 덮는 투명한 손잡이. 누르면 감정을 고르고, 끌면 따라 움직인다. */
export function CharacterHandle({
  step,
  onTap,
  onDrag,
  onDrop,
  onCancel,
}: {
  step: Step;
  onTap: () => void;
  onDrag: (point: Point) => void;
  onDrop: (point: Point) => void;
  onCancel: () => void;
}) {
  const startRef = useRef<{ client_x: number; client_y: number; grab: Point; dragging: boolean } | null>(null);

  function toPlan(event: ReactPointerEvent<SVGRectElement>): Point {
    const matrix = event.currentTarget.ownerSVGElement?.getScreenCTM();
    if (!matrix) return { x: step.x, y: step.y };
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { x: point.x, y: point.y };
  }
  function getTarget(event: ReactPointerEvent<SVGRectElement>, grab: Point): Point {
    const point = toPlan(event);
    return {
      x: Math.round(clamp(point.x - grab.x, 48, PLAN.width - 48)),
      y: Math.round(clamp(point.y - grab.y, 135, PLAN.height - 34)),
    };
  }
  function handlePointerDown(event: ReactPointerEvent<SVGRectElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = toPlan(event);
    startRef.current = {
      client_x: event.clientX,
      client_y: event.clientY,
      grab: { x: point.x - step.x, y: point.y - step.y },
      dragging: false,
    };
  }
  function handlePointerMove(event: ReactPointerEvent<SVGRectElement>) {
    const start = startRef.current;
    if (!start) return;
    if (!start.dragging && Math.hypot(event.clientX - start.client_x, event.clientY - start.client_y) < DRAG_THRESHOLD) return;
    start.dragging = true;
    onDrag(getTarget(event, start.grab));
  }
  function handlePointerUp(event: ReactPointerEvent<SVGRectElement>) {
    const start = startRef.current;
    startRef.current = null;
    if (!start) return;
    if (start.dragging) onDrop(getTarget(event, start.grab));
    else onTap();
  }
  function handleKeyDown(event: KeyboardEvent<SVGRectElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onTap();
    }
  }

  return (
    <rect
      x={step.x - 50 * step.scale}
      y={getHeadY(step)}
      width={100 * step.scale}
      height={FIGURE_HEIGHT * step.scale}
      rx={40 * step.scale}
      fill="transparent"
      role="button"
      tabIndex={0}
      aria-label="내 캐릭터: 누르면 감정 고르기, 끌면 이동"
      className="cursor-grab touch-none outline-none focus-visible:stroke-white focus-visible:stroke-2 active:cursor-grabbing"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        startRef.current = null;
        onCancel();
      }}
      onKeyDown={handleKeyDown}
    />
  );
}

/** 머리 위에 뜨는 감정 고르기. */
export function EmoteMenu({ step, onChoose, onClose }: { step: Step; onChoose: (emote: EmoteKey) => void; onClose: () => void }) {
  const menuRef = useDismiss<SVGGElement>(onClose);
  const width = EMOTES.length * 42 + 12;
  const x = clamp(step.x, width / 2 + 8, PLAN.width - width / 2 - 8);
  const y = Math.max(getHeadY(step) - 34, 32);

  return (
    <g ref={menuRef} transform={`translate(${x} ${y})`} role="group" aria-label="감정 고르기">
      <rect x={-width / 2} y={-24} width={width} height={48} rx={24} fill="#fffaf0" stroke="#7c523a" strokeWidth={1.6} />
      {EMOTES.map(({ emote, emoji, label }, index) => (
        <ChairButton key={emote} label={`감정: ${label}`} onSelect={() => onChoose(emote)}>
          <circle cx={-width / 2 + 27 + index * 42} r={19} fill="transparent" className="hover:fill-[#f1e2c6]" />
          <text x={-width / 2 + 27 + index * 42} y={9} textAnchor="middle" fontSize={26} pointerEvents="none">
            {emoji}
          </text>
        </ChairButton>
      ))}
    </g>
  );
}

/** 머리 옆 말풍선. 나타날 때 톡 튀어나온다. */
function Bubble({ step, side, children }: { step: Step; side: 1 | -1; children: ReactNode }) {
  const bubbleRef = useRef<SVGGElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const pop = bubbleRef.current?.animate(
      [{ transform: "scale(0)" }, { transform: "scale(1.15)", offset: 0.7 }, { transform: "scale(1)" }],
      { duration: 260, easing: "ease-out" }
    );
    return () => pop?.cancel();
  }, []);

  return (
    <g transform={`translate(${step.x + side * 40 * step.scale} ${Math.max(getHeadY(step) + 12, 62)})`} pointerEvents="none">
      <g ref={bubbleRef}>
        <path d={`M${side * 5},-8 L0,4 L${side * 18},-10 Z`} fill="#ffffff" stroke="#7c523a" strokeWidth={1.6} strokeLinejoin="round" />
        <rect x={side * 22 - 27} y={-52} width={54} height={44} rx={20} fill="#ffffff" stroke="#7c523a" strokeWidth={1.6} />
        <path d={`M${side * 6},-9.5 H${side * 17}`} stroke="#ffffff" strokeWidth={3} />
        <g transform={`translate(${side * 22} -30)`}>{children}</g>
      </g>
    </g>
  );
}

// 감정 말풍선이 떠 있는 시간.
const EMOTE_DURATION_MS = 5_000;

/** 감정 말풍선. 처음 나타난 때부터 5초 뒤에 사라진다. */
export function EmoteBubble({
  step,
  emote,
  visible,
}: {
  step: Step;
  emote: EmoteKey;
  /** 걸어가는 동안에는 숨긴다. 그동안에도 시간은 흐른다. */
  visible: boolean;
}) {
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setExpired(true), EMOTE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, []);
  if (expired || !visible) return null;

  const item = EMOTES.find((entry) => entry.emote === emote);
  // 오른쪽 끝에서는 말풍선이 잘리지 않게 왼쪽에 띄운다.
  return (
    <Bubble step={step} side={step.x > PLAN.width - 90 ? -1 : 1}>
      <text y={10} textAnchor="middle" fontSize={28} role="img" aria-label={item?.label}>
        {item?.emoji}
      </text>
    </Bubble>
  );
}

const SPEECH_SIZE = 15;
const SPEECH_LINE_HEIGHT = 20;
const SPEECH_MAX_WIDTH = 132;

/** 말풍선 폭에 맞춰 줄을 나눈다. 띄어쓰기가 있으면 거기서 나눈다. */
function wrapSpeech(text: string): string[] {
  const lines: string[] = [];
  let line = "";
  for (const letter of text) {
    if (line && getTextWidth(line + letter, SPEECH_SIZE) > SPEECH_MAX_WIDTH) {
      const space = line.lastIndexOf(" ");
      lines.push(space > 0 ? line.slice(0, space) : line);
      line = space > 0 ? line.slice(space + 1) : "";
    }
    line = (line + letter).trimStart();
  }
  return [...lines, line];
}

const getSpeechHeight = (text: string) => wrapSpeech(text).length * SPEECH_LINE_HEIGHT + 14;

/** 말을 건 사람 머리 위에 뜨는 말풍선. 상대와 반대쪽으로 조금 비켜서 띄운다. */
export function SpeechBubble({ speaker, listener, text }: { speaker: Step; listener: Step; text: string }) {
  const lines = wrapSpeech(text);
  const width = Math.max(...lines.map((line) => getTextWidth(line, SPEECH_SIZE)), 24) + 26;
  const height = getSpeechHeight(text);
  const side = speaker.x <= listener.x ? -1 : 1;
  const x = clamp(speaker.x + side * 34, width / 2 + 6, PLAN.width - width / 2 - 6);
  // 이름표 위에 띄우고, 배치도 위쪽으로 잘리면 그만큼 내린다.
  const bottom = Math.max(getHeadY(speaker) - 30, height + 6);
  const tail = clamp(speaker.x - x, -width / 2 + 18, width / 2 - 18);

  return (
    <g transform={`translate(${x} ${bottom})`} pointerEvents="none" role="img" aria-label={`말풍선: ${text}`}>
      <rect x={-width / 2} y={-height} width={width} height={height} rx={14} fill="#ffffff" stroke="#7c523a" strokeWidth={1.6} />
      <path d={`M${tail - 7},-1 L${tail},9 L${tail + 7},-1`} fill="#ffffff" stroke="#7c523a" strokeWidth={1.6} strokeLinejoin="round" />
      {lines.map((line, index) => (
        <text key={index} y={-height + 22 + index * SPEECH_LINE_HEIGHT} textAnchor="middle" fontSize={SPEECH_SIZE} fontWeight={600} fill="#3f2a18">
          {line}
        </text>
      ))}
    </g>
  );
}

/** 가까이 있는 두 캐릭터 위에 뜨는 "말 걸기 / 투닥거리기". 내가 하고 있는 것은 진하게 표시한다. */
export function InteractionMenu({
  me,
  other,
  other_name,
  current,
  speeches,
  onChoose,
}: {
  me: Step;
  other: Step;
  other_name: string;
  /** 내가 이 사람에게 하고 있는 것. */
  current?: InteractionKey;
  /** 두 사람 머리 위에 떠 있는 말풍선의 글. 가리지 않게 그 위로 비켜난다. */
  speeches: string[];
  onChoose: (interaction: InteractionKey, position: Point) => void;
}) {
  const x = clamp((me.x + other.x) / 2, 116, PLAN.width - 116);
  const above = Math.min(getHeadY(me), getHeadY(other)) - 42 - Math.max(0, ...speeches.map(getSpeechHeight));
  // 말풍선 위에 자리가 없으면 발밑에 띄운다.
  const y = above >= 30 || speeches.length === 0 ? Math.max(above, 30) : Math.max(me.y, other.y) + 30;
  return (
    <g transform={`translate(${x} ${y})`} role="group" aria-label={`${other_name}에게`}>
      <rect x={-108} y={-17} width={216} height={34} rx={17} fill="#fffaf0" stroke="#7c523a" strokeWidth={1.4} />
      {INTERACTIONS.map(({ interaction, emoji, label }, index) => {
        const active = interaction === current;
        return (
          <ChairButton
            key={interaction}
            label={`${other_name}에게 ${label}${active ? " (하는 중)" : ""}`}
            onSelect={() => onChoose(interaction, { x, y })}
          >
            <rect
              x={index === 0 ? -104 : -14}
              y={-13}
              width={index === 0 ? 86 : 118}
              height={26}
              rx={13}
              fill={active ? "#304137" : "#f1e2c6"}
              className={active ? undefined : "hover:fill-[#e3cda4]"}
            />
            <text
              x={index === 0 ? -61 : 45}
              y={5.5}
              textAnchor="middle"
              fontSize={15}
              fontWeight={700}
              fill={active ? "#fff4d6" : "#3f2a18"}
              pointerEvents="none"
            >
              {emoji} {label}
            </text>
          </ChairButton>
        );
      })}
    </g>
  );
}

const BURST = "M0,-24 L6,-10 L19,-17 L13,-4 L26,2 L12,7 L16,21 L3,12 L-7,24 L-8,10 L-23,13 L-13,2 L-25,-8 L-10,-9 L-14,-22 L-3,-12 Z";

/** 상대에게 뻗는 주먹 하나. 닿는 순간 타격 효과가 터진다. */
function Punch({ from, to, arm, delay, word }: { from: Point; to: Point; arm: { fill: string; line: string }; delay: number; word: string }) {
  const armRef = useRef<SVGGElement>(null);
  const gloveRef = useRef<SVGGElement>(null);
  const burstRef = useRef<SVGGElement>(null);
  const reach = Math.hypot(to.x - from.x, to.y - from.y);
  const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timing = { duration: PUNCH_MS, iterations: Infinity, delay, fill: "backwards" as const };
    // 살짝 당겼다가 빠르게 뻗고, 닿은 채로 잠깐 버틴 뒤 거둔다.
    const stretch = [
      { at: 0.22, offset: 0, easing: "ease-out" },
      { at: 0.1, offset: 0.18, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
      { at: 1, offset: PUNCH_HIT },
      { at: 0.96, offset: PUNCH_HIT + 0.1, easing: "ease-out" },
      { at: 0.22, offset: 0.8 },
      { at: 0.22, offset: 1 },
    ];
    const motions = [
      armRef.current?.animate(stretch.map(({ at, ...frame }) => ({ ...frame, transform: `scaleX(${at})` })), timing),
      gloveRef.current?.animate(stretch.map(({ at, ...frame }) => ({ ...frame, transform: `translateX(${at * reach}px)` })), timing),
      burstRef.current?.animate(
        [
          { transform: "scale(0) rotate(-20deg)", opacity: 0, offset: 0 },
          { transform: "scale(0.3) rotate(-20deg)", opacity: 0, offset: PUNCH_HIT - 0.01 },
          { transform: "scale(1.15) rotate(0deg)", opacity: 1, offset: PUNCH_HIT + 0.07 },
          { transform: "scale(1) rotate(4deg)", opacity: 1, offset: PUNCH_HIT + 0.22 },
          { transform: "scale(1.35) rotate(10deg)", opacity: 0, offset: PUNCH_HIT + 0.38 },
          { transform: "scale(0) rotate(-20deg)", opacity: 0, offset: 1 },
        ],
        timing
      ),
    ];
    return () => motions.forEach((motion) => motion?.cancel());
  }, [reach, delay]);

  return (
    <>
      <g transform={`translate(${from.x} ${from.y}) rotate(${angle})`}>
        <g ref={armRef}>
          <rect x={0} y={-6.5} width={reach} height={13} rx={4} fill={arm.line} />
          <rect x={0} y={-5} width={reach} height={10} fill={arm.fill} />
        </g>
        <g ref={gloveRef} style={{ transform: `translateX(${reach}px)` }}>
          <rect x={-13} y={-8.5} width={8} height={17} rx={2.5} fill="#fff7e6" stroke="#8f1d22" strokeWidth={1.6} />
          <path d="M-6,-9 C2,-15 17,-12 17,0 C17,12 2,15 -6,9 Z" fill="#e23b3f" stroke="#8f1d22" strokeWidth={1.8} strokeLinejoin="round" />
          <path d="M-3,-8 C1,-15 11,-13 9,-7 C7,-3 1,-3 -3,-4" fill="#ee5a5c" stroke="#8f1d22" strokeWidth={1.5} strokeLinejoin="round" />
          <ellipse cx={10} cy={5} rx={3} ry={2} fill="#ffffff" opacity={0.45} />
        </g>
      </g>
      <g transform={`translate(${to.x} ${to.y})`}>
        <g ref={burstRef}>
          <path d={BURST} fill="#ffcf3d" stroke="#d9541e" strokeWidth={2.2} strokeLinejoin="round" />
          <path d={BURST} transform="scale(0.62)" fill="#fffbe8" />
          <text y={4.5} textAnchor="middle" fontSize={13} fontWeight={800} fill="#c2331a">
            {word}
          </text>
        </g>
      </g>
    </>
  );
}

/** 투닥거리기. 누른 사람이 상대에게 두 주먹을 번갈아 뻗는다. */
export function TussleEffect({ actor, target, character }: { actor: Step; target: Step; character: CharacterKey }) {
  const angerRef = useRef<SVGGElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const motion = angerRef.current?.animate([{ transform: "scale(0.85)" }, { transform: "scale(1.15)" }], {
      duration: PUNCH_MS / 2,
      iterations: Infinity,
      direction: "alternate",
      easing: "ease-in-out",
    });
    return () => motion?.cancel();
  }, []);

  const facing = target.x >= actor.x ? 1 : -1;
  const punches = [-1, 1].map((side) => {
    const from = { x: actor.x + side * 30 * actor.scale, y: actor.y - 46 * actor.scale };
    const center = { x: target.x + side * 8 * target.scale, y: target.y - (side === 1 ? 84 : 56) * target.scale };
    // 상대 몸 가운데가 아니라 이쪽을 향한 겉면에서 멈춘다. 바짝 붙어 있어도 주먹은 보이게 뻗는다.
    const distance = Math.max(Math.hypot(center.x - from.x, center.y - from.y), 1);
    const reach = Math.max(distance - 30 * target.scale, distance * 0.8, 26);
    return {
      side,
      from,
      to: { x: from.x + ((center.x - from.x) / distance) * reach, y: from.y + ((center.y - from.y) / distance) * reach },
    };
  });

  return (
    <g pointerEvents="none" role="img" aria-label="주먹질">
      {punches.map(({ side, from, to }) => (
        <Punch
          key={side}
          from={from}
          to={to}
          arm={ARM_COLORS[character]}
          delay={side === facing ? 0 : PUNCH_MS / 2}
          word={side === 1 ? "퍽!" : "팍!"}
        />
      ))}
      <g transform={`translate(${actor.x - facing * 34 * actor.scale} ${getHeadY(actor) + 14})`}>
        <g ref={angerRef}>
          <text textAnchor="middle" fontSize={19}>
            💢
          </text>
        </g>
      </g>
    </g>
  );
}
