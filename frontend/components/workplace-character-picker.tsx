import { PawPrint } from "lucide-react";
import { CharacterPortrait, type CharacterKey } from "@/components/workplace-characters";
import { cn } from "@/lib/utils";

const CHARACTER_OPTIONS: { character: CharacterKey; name: string }[] = [
  { character: "dog", name: "몽이" },
  { character: "hamster", name: "햄찌" },
  { character: "koala", name: "코코" },
  { character: "duck", name: "덕이" },
  { character: "otter", name: "달이" },
  { character: "hedgehog", name: "도치" },
  { character: "sheep", name: "솜솜" },
  { character: "red_panda", name: "레서" },
  { character: "pig", name: "꿀이" },
  { character: "tiger", name: "호야" },
  { character: "bear", name: "보리" },
  { character: "squirrel", name: "도토리" },
  { character: "rabbit", name: "토비" },
  { character: "cat", name: "나비" },
  { character: "fox", name: "여울" },
  { character: "penguin", name: "펭" },
  { character: "owl", name: "부엉" },
  { character: "deer", name: "초롱" },
];

/** 배치도 아래에서 내 캐릭터를 고른다. 고른 캐릭터는 다음 로그인에도 그대로 쓴다. */
export function WorkplaceCharacterPicker({
  current,
  half,
  onChoose,
}: {
  current: CharacterKey;
  /** 팀 채팅과 나란히 있어서 폭을 반만 쓴다. */
  half: boolean;
  onChoose: (character: CharacterKey) => void;
}) {
  return (
    <section aria-label="내 캐릭터 고르기" className="flex flex-col rounded-2xl border border-border bg-card text-card-foreground">
      <header className="flex min-h-12 items-center border-b border-border px-4 py-2">
        <h2 className="flex items-center gap-2 text-sm font-bold">
          <PawPrint className="size-4" aria-hidden="true" />내 캐릭터 고르기
        </h2>
      </header>
      <ul className={cn("grid flex-1 grid-cols-6 gap-2 p-3", half ? "max-h-104" : "lg:grid-cols-9")}>
        {CHARACTER_OPTIONS.map(({ character, name }) => {
          const selected = character === current;
          return (
            <li key={character}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  if (!selected) onChoose(character);
                }}
                className={cn(
                  "flex size-full flex-col items-center justify-center gap-1 rounded-xl border-2 p-1.5 text-xs font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  selected
                    ? "border-emerald-600 bg-emerald-600/15 dark:border-emerald-400"
                    : "cursor-pointer border-transparent bg-muted/50 hover:bg-muted"
                )}
              >
                <CharacterPortrait character={character} className="w-full max-w-24" />
                {name}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
