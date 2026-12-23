import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { ChairButton } from "@/components/workplace-characters";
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

export function EmoteBubble({ step, emote }: { step: Step; emote: EmoteKey }) {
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

/** 가까이 있는 두 캐릭터 위에 뜨는 "말 걸기 / 투닥거리기". */
export function InteractionMenu({
  me,
  other,
  other_name,
  onChoose,
}: {
  me: Step;
  other: Step;
  other_name: string;
  onChoose: (interaction: InteractionKey) => void;
}) {
  const x = clamp((me.x + other.x) / 2, 116, PLAN.width - 116);
  const y = Math.max(Math.min(getHeadY(me), getHeadY(other)) - 42, 30);
  return (
    <g transform={`translate(${x} ${y})`} role="group" aria-label={`${other_name}에게`}>
      <rect x={-108} y={-17} width={216} height={34} rx={17} fill="#fffaf0" stroke="#7c523a" strokeWidth={1.4} />
      {INTERACTIONS.map(({ interaction, emoji, label }, index) => (
        <ChairButton key={interaction} label={`${other_name}에게 ${label}`} onSelect={() => onChoose(interaction)}>
          <rect x={index === 0 ? -104 : -14} y={-13} width={index === 0 ? 86 : 118} height={26} rx={13} fill="#f1e2c6" className="hover:fill-[#e3cda4]" />
          <text x={index === 0 ? -61 : 45} y={5.5} textAnchor="middle" fontSize={15} fontWeight={700} fill="#3f2a18" pointerEvents="none">
            {emoji} {label}
          </text>
        </ChairButton>
      ))}
    </g>
  );
}

function TalkDots() {
  return [-11, 0, 11].map((x, index) => (
    <circle key={x} cx={x} cy={0} r={3.8} fill="#7c523a" className="motion-safe:animate-pulse" style={{ animationDelay: `${index * 200}ms` }} />
  ));
}

/** 두 캐릭터 사이의 효과. 말 걸기는 번갈아 뜨는 말풍선, 투닥거리기는 먼지 구름과 별이다. */
export function InteractionEffect({ actor, target, interaction }: { actor: Step; target: Step; interaction: InteractionKey }) {
  const [actorTurn, setActorTurn] = useState(true);
  useEffect(() => {
    const timer = window.setInterval(() => setActorTurn((turn) => !turn), 1_400);
    return () => window.clearInterval(timer);
  }, []);

  if (interaction === "talk") {
    const speaker = actorTurn ? actor : target;
    const listener = actorTurn ? target : actor;
    return (
      <Bubble key={actorTurn ? "actor" : "target"} step={speaker} side={speaker.x <= listener.x ? -1 : 1}>
        <TalkDots />
      </Bubble>
    );
  }
  const x = (actor.x + target.x) / 2;
  const y = (actor.y + target.y) / 2 - 42;
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <g className="motion-safe:animate-pulse" fill="#fff7e6" stroke="#b9a58a" strokeWidth={1.4} opacity={0.92}>
        <circle cx={-17} cy={7} r={13} />
        <circle cx={17} cy={8} r={12} />
        <circle cx={0} cy={-6} r={15} />
        <circle cx={1} cy={12} r={13} />
      </g>
      {[
        { x: -26, y: -16, emoji: "💢" },
        { x: 27, y: -14, emoji: "⭐" },
        { x: 0, y: 6, emoji: "💥" },
      ].map((item, index) => (
        <text key={item.emoji} x={item.x} y={item.y} textAnchor="middle" fontSize={index === 2 ? 24 : 18} className="motion-safe:animate-bounce" style={{ animationDelay: `${index * 170}ms`, transformBox: "fill-box" }}>
          {item.emoji}
        </text>
      ))}
    </g>
  );
}
