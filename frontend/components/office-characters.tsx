import type { ReactNode } from "react";

export type AnimalKey = "squirrel" | "bear" | "rabbit" | "cat" | "fox" | "penguin" | "owl";

const INK = "#40241a";

type Pose = {
  /** 눈웃음을 지으며 입을 벌린다. */
  happy?: boolean;
  /** 눈을 감는다. */
  asleep?: boolean;
  /** 노트북에 가리지 않고 몸이 다 보일 때 배까지 그린다. */
  full?: boolean;
};

/** 좌우가 같은 부분은 오른쪽만 그리고 뒤집어서 왼쪽을 만든다. */
function Mirrored({ children }: { children: ReactNode }) {
  return (
    <>
      <g>{children}</g>
      <g transform="scale(-1 1)">{children}</g>
    </>
  );
}

function outline(stroke: string) {
  return { stroke, strokeWidth: 8, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
}

/** 감은 눈. 기분이 좋으면 위로, 자면 아래로 휜다. */
function ClosedEye({ x, y, happy }: { x: number; y: number; happy?: boolean }) {
  const [end, middle] = happy ? [y + 10, y - 30] : [y, y + 26];
  return <path d={`M${x - 23},${end} Q${x},${middle} ${x + 23},${end}`} fill="none" {...outline(INK)} strokeWidth={11} />;
}

function EyesAndCheeks({
  y,
  cheek_x = 102,
  blush = "#ee8d7c",
  happy,
  asleep,
}: Pose & { y: number; cheek_x?: number; blush?: string }) {
  return (
    <>
      {[-1, 1].map((side) => (
        <g key={side}>
          <ellipse cx={side * cheek_x} cy={y + 43} rx={23} ry={16} fill={blush} opacity={0.75} />
          {happy || asleep ? (
            <ClosedEye x={side * 67} y={y} happy={happy} />
          ) : (
            <>
              <ellipse cx={side * 67} cy={y} rx={17} ry={23} fill={INK} />
              <circle cx={side * 67 - 5} cy={y - 9} r={6.5} fill="#ffffff" />
            </>
          )}
        </g>
      ))}
    </>
  );
}

/** 코 밑의 ω 모양 입. y는 코 아래 끝이다. */
function Mouth({ y, width = 33, happy }: { y: number; width?: number; happy?: boolean }) {
  if (happy) {
    return (
      <>
        <path d={`M-32,${y + 8} Q0,${y + 18} 32,${y + 8} Q29,${y + 54} 0,${y + 54} Q-29,${y + 54} -32,${y + 8} Z`} fill="#8f3b34" {...outline(INK)} strokeWidth={6.5} />
        <path d={`M-17,${y + 43} Q0,${y + 28} 17,${y + 43} Q9,${y + 51} 0,${y + 51} Q-9,${y + 51} -17,${y + 43} Z`} fill="#f28b8b" />
      </>
    );
  }
  return (
    <path
      d={`M0,${y} V${y + 14} M${-width},${y + 12} Q${-width * 0.55},${y + 34} 0,${y + 14} Q${width * 0.55},${y + 34} ${width},${y + 12}`}
      fill="none"
      {...outline(INK)}
      strokeWidth={7}
    />
  );
}

/** 노트북 양옆으로 팔이 보이는 몸통. */
function Body({ fill, stroke, belly }: { fill: string; stroke: string; belly?: string }) {
  return (
    <>
      <path
        d="M-100,-240 C-150,-195 -190,-135 -188,-95 C-186,-58 -165,-42 -140,-36 L140,-36 C165,-42 186,-58 188,-95 C190,-135 150,-195 100,-240 Z"
        fill={fill}
        {...outline(stroke)}
      />
      {belly && <path d="M-92,-40 C-112,-130 -78,-215 0,-222 C78,-215 112,-130 92,-40 Z" fill={belly} />}
    </>
  );
}

/** 머리 아래쪽 그늘과 위쪽 빛. 머리 모양(d)대로 잘라서 입체감을 준다. */
function Head({ id, d, fill, stroke, children }: { id: string; d: string; fill: string; stroke: string; children?: ReactNode }) {
  return (
    <>
      <clipPath id={id}>
        <path d={d} />
      </clipPath>
      <path d={d} fill={fill} />
      <g clipPath={`url(#${id})`}>
        {children}
        <path d="M-200,-275 Q0,-195 200,-275 V-180 H-200 Z" fill={stroke} opacity={0.12} />
        <ellipse cx={0} cy={-478} rx={92} ry={20} fill="#ffffff" opacity={0.13} />
      </g>
      <path d={d} fill="none" {...outline(stroke)} />
    </>
  );
}

function Bear(pose: Pose) {
  const line = outline("#5a2f1a");
  return (
    <>
      <Body fill="#b27d45" stroke="#5a2f1a" belly={pose.full ? "#ecc48f" : undefined} />
      <Mirrored>
        <circle cx={121} cy={-460} r={50} fill="#b27d45" {...line} />
        <circle cx={118} cy={-456} r={28} fill="#7e5233" />
      </Mirrored>
      <Head
        id="bear-head"
        d="M0,-500 C95,-500 140,-450 152,-390 C172,-340 172,-300 150,-265 C120,-225 60,-215 0,-215 C-60,-215 -120,-225 -150,-265 C-172,-300 -172,-340 -152,-390 C-140,-450 -95,-500 0,-500 Z"
        fill="#b88349"
        stroke="#5a2f1a"
      />
      <ellipse cx={0} cy={-296} rx={62} ry={53} fill="#ecc48f" />
      <EyesAndCheeks {...pose} y={-347} />
      <ellipse cx={0} cy={-322} rx={23} ry={15} fill={INK} />
      <ellipse cx={-6} cy={-328} rx={7} ry={3.5} fill="#ffffff" opacity={0.35} />
      <Mouth happy={pose.happy} y={-308} />
    </>
  );
}

function Squirrel(pose: Pose) {
  const line = outline("#5f2c18");
  return (
    <>
      {/* 말린 꼬리 */}
      <path
        d="M110,-420 C130,-510 180,-545 240,-540 C330,-535 372,-470 369,-410 C367,-350 335,-303 285,-303 C274,-303 266,-305 260,-309 C272,-250 268,-190 247,-130 C232,-100 205,-85 177,-78 L120,-78 Z"
        fill="#bd6c43"
      />
      <path d="M130,-90 C185,-200 105,-430 250,-512 C172,-512 128,-450 112,-400 Z" fill="#8f4a2c" opacity={0.6} />
      <path
        d="M260,-309 C272,-250 268,-190 247,-130 C232,-100 205,-85 177,-78 C216,-140 216,-210 208,-290 C204,-372 240,-424 290,-424 C332,-421 344,-384 326,-358 C310,-338 286,-333 262,-335 Z"
        fill="#edbf8b"
      />
      <path
        d="M110,-420 C130,-510 180,-545 240,-540 C330,-535 372,-470 369,-410 C367,-350 335,-303 285,-303 C240,-306 232,-388 285,-388 M260,-309 C272,-250 268,-190 247,-130 C232,-100 205,-85 177,-78"
        fill="none"
        {...line}
      />
      <Body fill="#bd6c43" stroke="#5f2c18" belly={pose.full ? "#f2c892" : undefined} />
      <Mirrored>
        <path d="M124,-425 C130,-490 112,-530 97,-534 C78,-526 62,-500 56,-476 Z" fill="#bd6c43" {...line} />
        <path d="M112,-440 C116,-485 105,-508 97,-512 C84,-502 76,-485 73,-468 Z" fill="#f0c794" />
      </Mirrored>
      <Head
        id="squirrel-head"
        d="M0,-495 C80,-495 130,-440 138,-345 C170,-325 172,-285 150,-262 C115,-225 60,-218 0,-218 C-60,-218 -115,-225 -150,-262 C-172,-285 -170,-325 -138,-345 C-130,-440 -80,-495 0,-495 Z"
        fill="#bd6c43"
        stroke="#5f2c18"
      >
        <path
          d="M0,-318 C-14,-370 -40,-412 -83,-411 C-120,-407 -136,-370 -140,-338 L-190,-320 V-200 H190 V-320 L140,-338 C136,-370 120,-407 83,-411 C40,-412 14,-370 0,-318 Z"
          fill="#f2c892"
        />
        <path d="M-15,-500 H15 C15,-450 9,-418 0,-404 C-9,-418 -15,-450 -15,-500 Z" fill="#8f4a2c" />
        <Mirrored>
          <path d="M28,-500 H58 C56,-465 48,-443 36,-434 C29,-450 27,-475 28,-500 Z" fill="#8f4a2c" />
        </Mirrored>
      </Head>
      <EyesAndCheeks {...pose} y={-342} cheek_x={107} />
      {!pose.happy && <path d="M-14,-281 Q0,-287 14,-281 Q14,-257 0,-257 Q-14,-257 -14,-281 Z" fill="#ffffff" {...line} strokeWidth={5} />}
      <ellipse cx={0} cy={-312} rx={18} ry={12} fill={INK} />
      <Mouth happy={pose.happy} y={-301} width={38} />
    </>
  );
}

function Rabbit(pose: Pose) {
  const line = outline("#7b5138");
  return (
    <>
      <Mirrored>
        <path d="M80,-440 C135,-540 142,-640 106,-660 C60,-680 24,-590 27,-470 Z" fill="#fdf9f1" {...line} />
        <path d="M76,-468 C112,-545 116,-618 100,-632 C70,-640 44,-560 46,-478 Z" fill="#f6a9ae" />
      </Mirrored>
      <Body fill="#fdf9f1" stroke="#7b5138" belly={pose.full ? "#f7ead9" : undefined} />
      <Head
        id="rabbit-head"
        d="M0,-485 C80,-485 125,-420 145,-340 C164,-290 150,-255 118,-238 C80,-216 40,-214 0,-214 C-40,-214 -80,-216 -118,-238 C-150,-255 -164,-290 -145,-340 C-125,-420 -80,-485 0,-485 Z"
        fill="#fdf9f1"
        stroke="#7b5138"
      />
      <EyesAndCheeks {...pose} y={-340} blush="#f4a0a6" />
      <path d="M-15,-316 Q0,-322 15,-316 Q10,-303 0,-300 Q-10,-303 -15,-316 Z" fill="#ec8f98" />
      <Mouth happy={pose.happy} y={-300} />
    </>
  );
}

function Cat(pose: Pose) {
  const line = outline("#3e3f47");
  return (
    <>
      <Body fill="#8d9098" stroke="#3e3f47" belly={pose.full ? "#e1e2e7" : undefined} />
      <Mirrored>
        <path d="M150,-385 C153,-460 146,-526 128,-530 C98,-524 66,-500 42,-474 Z" fill="#8d9098" {...line} />
        <path d="M132,-425 C134,-470 130,-497 122,-501 C104,-496 88,-482 76,-466 Z" fill="#f6a9a6" />
      </Mirrored>
      <Head
        id="cat-head"
        d="M0,-486 C90,-486 150,-430 158,-340 C160,-260 90,-218 0,-218 C-90,-218 -160,-260 -158,-340 C-150,-430 -90,-486 0,-486 Z"
        fill="#93969e"
        stroke="#3e3f47"
      >
        <path d="M-13,-490 H13 C13,-450 8,-425 0,-416 C-8,-425 -13,-450 -13,-490 Z" fill="#666973" />
        <Mirrored>
          <path d="M24,-490 H46 C46,-460 41,-440 33,-430 C26,-442 23,-462 24,-490 Z" fill="#666973" />
        </Mirrored>
      </Head>
      <ellipse cx={0} cy={-285} rx={59} ry={42} fill="#e1e2e7" />
      <EyesAndCheeks {...pose} y={-338} cheek_x={98} blush="#f2a3a3" />
      <ellipse cx={0} cy={-309} rx={14} ry={9} fill="#b5564c" />
      <Mouth happy={pose.happy} y={-300} width={31} />
      <Mirrored>
        <path d="M126,-308 L180,-317 M126,-292 L176,-278" fill="none" {...line} strokeWidth={5.5} />
      </Mirrored>
    </>
  );
}

function Fox(pose: Pose) {
  const line = outline("#6b2c14");
  return (
    <>
      {/* 끝이 하얀 꼬리 */}
      <path
        d="M150,-120 C175,-250 230,-290 290,-315 C330,-332 345,-350 354,-379 C392,-320 402,-230 372,-160 C340,-85 270,-48 190,-56 L150,-70 Z"
        fill="#ea7430"
      />
      <path d="M190,-56 C270,-48 340,-85 372,-160 C330,-110 260,-90 170,-92 Z" fill="#c4551d" opacity={0.6} />
      <path
        d="M262,-302 C330,-330 345,-350 354,-379 C392,-320 400,-245 378,-176 L358,-222 L335,-196 L320,-240 L295,-226 L298,-268 L264,-272 Z"
        fill="#fbecd2"
      />
      <path
        d="M150,-120 C175,-250 230,-290 290,-315 C330,-332 345,-350 354,-379 C392,-320 402,-230 372,-160 C340,-85 270,-48 190,-56 L150,-70 Z"
        fill="none"
        {...line}
      />
      <Body fill="#ea7430" stroke="#6b2c14" belly={pose.full ? "#fcf0da" : undefined} />
      <Mirrored>
        <path d="M148,-385 C166,-465 160,-545 137,-558 C102,-550 62,-512 40,-474 Z" fill="#ea7430" />
        <path d="M157,-482 C158,-522 152,-549 137,-558 C112,-552 88,-534 70,-513 L92,-505 L104,-490 L136,-500 Z" fill="#6a3a26" />
        <path d="M134,-410 C146,-465 142,-512 132,-522 C108,-508 88,-484 76,-458 Z" fill="#fbecd2" />
        <path d="M148,-385 C166,-465 160,-545 137,-558 C102,-550 62,-512 40,-474" fill="none" {...line} />
      </Mirrored>
      <Head
        id="fox-head"
        d="M0,-493 C75,-493 125,-455 145,-392 C155,-365 170,-340 183,-318 L167,-306 L178,-298 C150,-250 80,-226 0,-226 C-80,-226 -150,-250 -178,-298 L-167,-306 L-183,-318 C-170,-340 -155,-365 -145,-392 C-125,-455 -75,-493 0,-493 Z"
        fill="#ee7a35"
        stroke="#6b2c14"
      >
        <path
          d="M-190,-314 C-130,-334 -80,-318 -38,-292 Q0,-322 38,-292 C80,-318 130,-334 190,-314 V-200 H-190 Z"
          fill="#fcf0da"
        />
      </Head>
      <Mirrored>
        <ellipse cx={57} cy={-389} rx={14} ry={9} fill="#fcf0da" transform="rotate(18 57 -389)" />
      </Mirrored>
      <EyesAndCheeks {...pose} y={-339} blush="#f7a98f" />
      <ellipse cx={0} cy={-305} rx={20} ry={14} fill={INK} />
      <Mouth happy={pose.happy} y={-292} width={35} />
    </>
  );
}

function Penguin(pose: Pose) {
  const line = outline("#23242b");
  return (
    <>
      {/* 날개가 노트북 양옆으로 나온 몸통 */}
      <path
        d="M-110,-250 C-160,-195 -200,-135 -207,-97 C-206,-74 -180,-74 -150,-90 L-140,-36 H140 L150,-90 C180,-74 206,-74 207,-97 C200,-135 160,-195 110,-250 Z"
        fill="#454751"
        {...line}
      />
      <path d="M-92,-236 H92 C112,-180 118,-100 110,-38 H-110 C-118,-100 -112,-180 -92,-236 Z" fill="#ffffff" />
      <path d="M-14,-490 Q-4,-506 0,-494 Q6,-506 14,-490 Z" fill="#454751" {...line} />
      <Head
        id="penguin-head"
        d="M0,-494 C95,-494 160,-430 160,-330 C160,-262 90,-222 0,-222 C-90,-222 -160,-262 -160,-330 C-160,-430 -95,-494 0,-494 Z"
        fill="#454751"
        stroke="#23242b"
      >
        <path
          d="M0,-322 C-18,-396 -45,-412 -75,-412 C-124,-410 -138,-362 -137,-318 C-134,-262 -80,-228 0,-228 C80,-228 134,-262 137,-318 C138,-362 124,-410 75,-412 C45,-412 18,-396 0,-322 Z"
          fill="#ffffff"
        />
      </Head>
      <EyesAndCheeks {...pose} y={-333} cheek_x={97} blush="#f3a3a5" />
      {pose.happy && <path d="M-34,-298 Q0,-290 34,-298 Q26,-246 0,-246 Q-26,-246 -34,-298 Z" fill="#c9562b" {...outline("#7a4a12")} strokeWidth={5} />}
      <path d="M-40,-301 Q0,-346 40,-301 Q0,-262 -40,-301 Z" fill="#d98a1e" {...outline("#7a4a12")} strokeWidth={5} />
      <path d="M-40,-301 Q0,-346 40,-301 Q0,-286 -40,-301 Z" fill="#f7b73c" {...outline("#7a4a12")} strokeWidth={5} />
    </>
  );
}

function Owl(pose: Pose) {
  const line = outline("#4d2c1e");
  const closed = pose.happy || pose.asleep;
  return (
    <>
      <Body fill="#8b6149" stroke="#4d2c1e" />
      <path d="M-88,-218 Q0,-262 88,-218 Q84,-150 0,-150 Q-84,-150 -88,-218 Z" fill="#f3dcb8" />
      <Head
        id="owl-head"
        d="M0,-494 C90,-494 162,-430 162,-345 C162,-275 90,-238 0,-238 C-90,-238 -162,-275 -162,-345 C-162,-430 -90,-494 0,-494 Z"
        fill="#8b6149"
        stroke="#4d2c1e"
      >
        <Mirrored>
          <circle cx={70} cy={-345} r={72} fill="#fbecd2" />
        </Mirrored>
        {[[-26, -464], [0, -468], [26, -464], [-14, -446], [14, -446], [0, -430]].map(([x, y]) => (
          <ellipse key={`${x}${y}`} cx={x} cy={y} rx={4.5} ry={6.5} fill="#c79a78" />
        ))}
      </Head>
      <Mirrored>
        <circle cx={66} cy={-347} r={44} fill="#f3c56d" />
        {!closed && <circle cx={66} cy={-347} r={31} fill={INK} />}
        <path
          d="M0,-358 C35,-420 75,-434 115,-424 C140,-432 153,-455 152,-482 L139,-475 C147,-487 146,-501 138,-507 C116,-480 45,-470 0,-358 Z"
          fill="#a5765a"
          {...line}
        />
      </Mirrored>
      {[-66, 66].map((x) =>
        closed ? (
          <ClosedEye key={x} x={x} y={-350} happy={pose.happy} />
        ) : (
          <circle key={x} cx={x - 9} cy={-358} r={9} fill="#ffffff" />
        )
      )}
      <path d="M0,-338 C20,-336 24,-314 14,-296 Q6,-282 0,-276 Q-6,-282 -14,-296 C-24,-314 -20,-336 0,-338 Z" fill="#eda93a" {...line} strokeWidth={5} />
    </>
  );
}

const ANIMALS: Record<AnimalKey, (pose: Pose) => React.JSX.Element> = {
  squirrel: Squirrel,
  bear: Bear,
  rabbit: Rabbit,
  cat: Cat,
  fox: Fox,
  penguin: Penguin,
  owl: Owl,
};

/** 의자에 앉은 관리실 캐릭터. 캐릭터는 크게 그린 뒤 책상 크기에 맞춰 줄인다. 기준점은 책상 윗면 가운데다. */
export function OfficeAnimal({ animal }: { animal: AnimalKey }) {
  const Animal = ANIMALS[animal];
  return (
    <g transform="scale(0.231)">
      <Animal />
    </g>
  );
}

/** 관리실 캐릭터를 작업장 캐릭터와 같은 크기로 그린다. 기준점은 몸 아래쪽 가운데다. */
export function WorkplaceAnimal({ animal, happy, asleep }: { animal: AnimalKey; happy: boolean; asleep?: boolean }) {
  const Animal = ANIMALS[animal];
  return (
    <g transform="translate(0 7) scale(0.31)">
      <Animal happy={happy} asleep={asleep} full />
    </g>
  );
}
