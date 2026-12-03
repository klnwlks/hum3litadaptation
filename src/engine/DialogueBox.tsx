import { useEffect, useState } from "react";
import { fullyRevealed, lineText, revealed, type Dialogue } from "./dialogue";
import { Flipbook } from "./Flipbook";
import type { Choice } from "./types";

// Layout after RPG Maker (name tab, separate choice window, pause arrow); look is the engine's own.
const BOX = "border-4 border-white bg-black";

export function DialogueBox({
  dialogue,
  choices,
}: {
  dialogue: Dialogue;
  choices: Choice[];
}) {
  const now = useTypewriterClock(dialogue);
  const line = dialogue.lines[dialogue.index];
  const speaker = typeof line === "string" ? undefined : line.speaker;
  const portrait = typeof line === "string" ? undefined : line.portrait;
  const image = typeof line === "string" ? undefined : line.image;
  const full = typeof line === "string" ? false : line.full;
  const done = fullyRevealed(dialogue, now);
  const text = lineText(line);
  // An image-only line: the picture is the line, so no box.
  const bare = text === "" && choices.length === 0;
  return (
    <>
      {image && (
        <div className={`pointer-events-none absolute inset-0 flex items-center justify-center ${full ? "" : "p-6"}`}>
          <Flipbook frames={image} className={`${full ? "h-full object-cover object-[50%_80%]" : "h-[60%] object-contain"} w-full`} />
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-4 pointer-coarse:pb-56">
        <div className="relative w-full max-w-3xl font-mono text-lg leading-relaxed text-white">
          {speaker && !bare && <h2 className={`${BOX} absolute bottom-full left-0 mb-1 px-3 py-0.5 font-bold`}>{speaker}</h2>}
          {done && choices.length > 0 && (
            <div className={`${BOX} absolute right-0 bottom-full mb-1 p-2`}>
              <ul>
                {choices.map((c, i) => (
                  <li
                    key={c.text}
                    className={i === dialogue.choice ? "bg-white px-2 text-black" : "px-2"}
                  >
                    {c.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {bare ? (
            <span className="block text-center animate-pulse text-sm">▼</span>
          ) : (
            <div className={`${BOX} relative flex min-h-32 gap-4 p-4`}>
              {portrait && (
                <Flipbook frames={portrait} className="size-24 shrink-0 object-contain [image-rendering:pixelated]" />
              )}
              <p className="min-w-0 flex-1">{text.slice(0, revealed(dialogue, now))}</p>
              {done && choices.length === 0 && (
                <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 animate-pulse text-sm">▼</span>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function useTypewriterClock(dialogue: Dialogue): number {
  const [now, setNow] = useState(() => performance.now());
  const running = !fullyRevealed(dialogue, now);
  useEffect(() => {
    if (!running) return;
    let id = requestAnimationFrame(function tick(t) {
      setNow(t);
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [running]);
  return now;
}
