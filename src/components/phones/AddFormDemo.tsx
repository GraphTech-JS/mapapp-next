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

// Scrollable form area: screenshot rows 333–2286, scrolls by 181px to reveal «Зберегти».
const VIEW = box(0, 333, 1179, 2286);
const STRIP_H = 2134;
const SCROLL = 181;
const sbox = (x1: number, y1: number, x2: number, y2: number) => ({
  left: `${(x1 / 1179) * 100}%`,
  top: `${(y1 / STRIP_H) * 100}%`,
  width: `${((x2 - x1) / 1179) * 100}%`,
  height: `${((y2 - y1) / STRIP_H) * 100}%`,
});

const FIELDS = [
  { frame: sbox(48, 0, 1130, 118), cover: sbox(76, 12, 1110, 106), text: "Аптека «Бажаємо здоров'я»" },
  { frame: sbox(48, 268, 1130, 538), cover: sbox(76, 284, 1110, 524), text: "Ліки, вітаміни й товари для дітей. Вхід з двору.", multiline: true },
  { frame: sbox(48, 562, 1130, 684), cover: sbox(150, 574, 1040, 672), text: "Буд. 3, секція 2" },
  { frame: sbox(48, 708, 1130, 826), cover: sbox(76, 720, 1110, 814), text: "+380 67 123 45 67" },
];
const PHOTO = sbox(48, 1512, 336, 1800);
const SAVE = sbox(48, 1956, 1130, 2086);
const SCREEN = box(0, 0, 1179, 2556);

type Phase = "typing" | "photo" | "scroll" | "press" | "done" | "reset";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function AddFormDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState<number[]>(() => FIELDS.map(() => 0));
  const [active, setActive] = useState(-1);
  const [phase, setPhase] = useState<Phase>("typing");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(FIELDS.map((f) => f.text.length));
      setPhase("photo");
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
            await sleep(40 + Math.random() * 60);
          }
          await sleep(350);
        }
        setActive(-1);
        setPhase("photo");
        await sleep(1100);
        setPhase("scroll");
        await sleep(900);
        setPhase("press");
        await sleep(220);
        setPhase("done");
        await sleep(3400);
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

  const scrolled = phase === "scroll" || phase === "press" || phase === "done";
  const photo = phase === "photo" || scrolled;

  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 text-[3.7cqw] leading-[1.3] text-ink">
      <div style={VIEW} className="absolute overflow-hidden">
        <div
          style={{
            height: `${(STRIP_H / (2286 - 333)) * 100}%`,
            backgroundImage: "url(/screens/add-scroll.jpg)",
            transform: scrolled ? `translateY(-${(SCROLL / STRIP_H) * 100}%)` : undefined,
          }}
          className="absolute inset-x-0 top-0 bg-[length:100%_100%] transition-transform duration-700 ease-[cubic-bezier(.3,.8,.3,1)]"
        >
          {FIELDS.map((f, i) => (
            <div key={i}>
              <div
                style={f.frame}
                className={`absolute rounded-[3.4cqw] outline-2 -outline-offset-2 transition-[outline-color] duration-200 ${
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
            style={{ ...PHOTO, backgroundImage: "url(/screens/add-photo.jpg)" }}
            className={`absolute rounded-[3.4cqw] bg-cover bg-center transition duration-500 ease-[cubic-bezier(.3,1.4,.5,1)] ${
              photo ? "scale-100 opacity-100" : "scale-75 opacity-0"
            }`}
          />
          <div
            style={SAVE}
            className={`absolute rounded-[4.9cqw] transition duration-200 ${phase === "press" ? "scale-95 bg-black/15" : "bg-transparent"}`}
          />
        </div>
      </div>
      <MapReveal open={phase === "done"} />
    </div>
  );
}

function MapReveal({ open }: { open: boolean }) {
  return (
    <div style={SCREEN} className="absolute overflow-hidden rounded-[12cqw] [clip-path:inset(0_round_12cqw)]">
      <div
        className={`absolute inset-0 transition-[translate,visibility] duration-500 ease-[cubic-bezier(.25,.9,.3,1)] ${open ? "visible translate-x-0" : "invisible translate-x-full"}`}
      >
        <div
          style={{ backgroundImage: "url(/screens/map-v4.png)", width: "111.28%", height: "104.42%", left: "-5.64%", top: "-2.21%" }}
          className="absolute bg-[length:100%_100%]"
        />

        <div className="absolute top-[57%] left-[55%] -translate-x-1/2 -translate-y-full">
          <div
            className={`absolute bottom-[calc(100%+1.5cqw)] left-1/2 -translate-x-1/2 rounded-[3cqw] bg-white px-[2.6cqw] py-[1.6cqw] text-center whitespace-nowrap shadow-[0_2cqw_5cqw_-1cqw_rgba(60,30,10,.35)] transition duration-400 delay-[1100ms] ${
              open ? "translate-y-0 opacity-100" : "translate-y-[2cqw] opacity-0"
            }`}
          >
            <b className="block text-[3.3cqw] leading-tight text-ink">Аптека «Бажаємо здоров'я»</b>
            <span className="text-[2.7cqw] font-semibold text-orange-deep">Новий · Буд. 3, секція 2</span>
          </div>
          <div
            className={`relative transition duration-500 delay-[650ms] ease-[cubic-bezier(.3,1.6,.5,1)] ${
              open ? "translate-y-0 opacity-100" : "-translate-y-[10cqw] opacity-0"
            }`}
          >
            <span className={`absolute inset-0 rounded-full bg-orange/40 ${open ? "animate-ping" : ""}`} />
            <span className="relative grid size-[10cqw] place-items-center rounded-full border-[0.8cqw] border-orange bg-white text-[5cqw] shadow-[0_1.5cqw_3cqw_rgba(60,30,10,.3)]">💊</span>
            <span className="absolute top-full left-1/2 -mt-[0.6cqw] size-[2.4cqw] -translate-x-1/2 rotate-45 bg-orange" />
          </div>
        </div>
      </div>
    </div>
  );
}
