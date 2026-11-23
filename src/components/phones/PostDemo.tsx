"use client";

import { useEffect, useRef, useState } from "react";

const W = 1315;
const H = 2672;
const OX = 68;
const OY = 58;
const box = (x1: number, y1: number, x2: number, y2: number) => ({
  left: `${((x1 + OX) / W) * 100}%`,
  top: `${((y1 + OY) / H) * 100}%`,
  width: `${((x2 - x1) / W) * 100}%`,
  height: `${((y2 - y1) / H) * 100}%`,
});

const FIELDS = [
  { frame: box(48, 521, 1130, 651), cover: box(76, 533, 1110, 639), text: "Дегустація кави в суботу" },
  { frame: box(48, 687, 1130, 1047), cover: box(76, 703, 1110, 1033), text: "Чекаємо сусідів о 12:00 біля буд. 3. Перша чашка — безкоштовно!", multiline: true },
];
const PAGE_CARD = box(48, 1478, 1131, 1737);
const PUBLISH = box(48, 2172, 1131, 2286);
const SCREEN = box(0, 0, 1179, 2556);

type Phase = "typing" | "tap" | "pick" | "press" | "sent" | "reset";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function PostDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState<number[]>(() => FIELDS.map(() => 0));
  const [active, setActive] = useState(-1);
  const [phase, setPhase] = useState<Phase>("typing");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(FIELDS.map((f) => f.text.length));
      setPhase("pick");
      return;
    }

    let cancelled = false;
    let running = false;
    let visible = false;

    async function run() {
      running = true;
      while (!cancelled && visible) {
        setPhase("typing");
        setTyped(FIELDS.map(() => 0));
        await sleep(700);
        for (let i = 0; i < FIELDS.length && !cancelled; i++) {
          setActive(i);
          for (let c = 1; c <= FIELDS[i].text.length && !cancelled; c++) {
            setTyped((t) => t.map((v, j) => (j === i ? c : v)));
            await sleep(35 + Math.random() * 55);
          }
          await sleep(350);
        }
        setActive(-1);
        setPhase("tap");
        await sleep(250);
        setPhase("pick");
        await sleep(1100);
        setPhase("press");
        await sleep(220);
        setPhase("sent");
        await sleep(3200);
        setPhase("reset");
        await sleep(450);
      }
      running = false;
    }

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible && !running) run();
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
    };
  }, []);

  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 text-[3.7cqw] leading-[1.3] text-ink">
      {FIELDS.map((f, i) => (
        <div key={i}>
          <div
            style={f.frame}
            className={`absolute rounded-[3.4cqw] outline-2 transition-[outline-color] duration-200 ${
              active === i ? "outline-orange" : "outline-transparent"
            }`}
          />
          {(typed[i] > 0 || active === i) && (
            <div
              style={f.cover}
              className={`absolute flex bg-white px-[1cqw] transition-opacity duration-300 ${
                f.multiline ? "items-start pt-[0.6cqw]" : "items-center"
              } ${phase === "reset" ? "opacity-0" : ""}`}
            >
              <span className={f.multiline ? "" : "truncate"}>
                {f.text.slice(0, typed[i])}
                {active === i && <span className="animate-caret ml-px inline-block h-[1.1em] w-[0.4cqw] translate-y-[0.15em] bg-orange" />}
              </span>
            </div>
          )}
        </div>
      ))}

      <div
        style={PAGE_CARD}
        className={`absolute rounded-[3.8cqw] transition duration-200 ${phase === "tap" ? "scale-[.98] bg-black/10" : "bg-transparent"}`}
      />
      <div
        style={PUBLISH}
        className={`absolute rounded-[4.9cqw] transition duration-200 ${phase === "press" ? "scale-95 bg-black/15" : "bg-transparent"}`}
      />

      <div style={SCREEN} className="absolute overflow-hidden rounded-[12cqw] [clip-path:inset(0_round_12cqw)]">
        <div
          className={`absolute inset-x-0 top-[13cqw] flex justify-center transition duration-500 ease-[cubic-bezier(.2,1.25,.35,1)] ${
            phase === "sent" ? "translate-y-0 opacity-100" : "-translate-y-[200%] opacity-0"
          }`}
        >
          <div className="flex items-center gap-[1.8cqw] rounded-full bg-ink px-[4cqw] py-[2.2cqw] text-[3.1cqw] font-semibold whitespace-nowrap text-white shadow-[0_3cqw_8cqw_-2cqw_rgba(30,20,10,.45)]">
            <span className="grid size-[4.4cqw] place-items-center rounded-full bg-orange text-[2.6cqw]">✓</span>
            Опубліковано на сторінці закладу
          </div>
        </div>
      </div>
    </div>
  );
}
