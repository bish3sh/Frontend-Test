"use client";

import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Heart } from "lucide-react";
import { N, slotOf, byGroup, travel, blurPx } from "./Carousel1";

gsap.registerPlugin(useGSAP);

/*
  Bottom product strip.
  Cells stay in card order in a 5-column grid and are slid into their slots
  with GSAP, so they move exactly like the top carousel.
  HeroSection owns the timelines; this component adds its part through the ref:
    addScroll(tl)        strip rises, then its cards jump up middle -> edges
    navigate(tl, dir)    slide every cell to its neighbouring slot
*/
const Carousel2 = forwardRef(function Carousel2({ items }, ref) {
  const stripRef = useRef(null);
  const active = useRef(0);
  const [liked, setLiked] = useState({});

  const getCells = () => [...stripRef.current.querySelectorAll("[data-cell]")];

  // A cell's offset from its own grid column to the column of its slot
  const offset = (id, slot, cellW) => (slot - id) * cellW;

  const layout = () => {
    const cells = getCells();
    const w = cells[0].offsetWidth;
    cells.forEach((cell, id) => {
      const slot = slotOf(id, active.current);
      gsap.set(cell, { x: offset(id, slot, w), "--b": blurPx(slot) });
    });
  };

  useGSAP(
    () => {
      layout();
      window.addEventListener("resize", layout);
      return () => window.removeEventListener("resize", layout);
    },
    { scope: stripRef }
  );

  useImperativeHandle(ref, () => ({
    addScroll(tl, at = 0) {
      const inners = getCells().map((cell) => cell.firstElementChild);
      gsap.set(stripRef.current, { opacity: 0, yPercent: 100 });
      gsap.set(inners, { opacity: 0, y: 70 });

      // Strip rises, then its cards jump up like the top row
      tl.to(stripRef.current, { yPercent: 0, opacity: 1, duration: 1, ease: "sine.out" }, at + 0.45);
      byGroup(inners).forEach((targets, group) => {
        tl.to(targets, { y: 0, opacity: 1, duration: 0.7, ease: "power2.out" }, at + 0.65 + group * 0.25);
      });
    },

    navigate(tl, dir) {
      const from = active.current;
      const to = (from + dir + N) % N;
      active.current = to;

      const cells = getCells();
      const w = cells[0].offsetWidth;
      cells.forEach((cell, id) => {
        travel(tl, cell, {
          from: slotOf(id, from),
          to: slotOf(id, to),
          dir,
          target: { x: offset(id, slotOf(id, to), w), "--b": blurPx(slotOf(id, to)) },
          shift: w * 0.4,
        });
      });
    },
  }));

  return (
    <div
      ref={stripRef}
      className="absolute inset-x-0 bottom-0 z-20 overflow-hidden border-t border-black/10 bg-white text-black"
    >
      <div className="grid grid-cols-5 bg-[linear-gradient(to_right,rgba(0,0,0,0.1)_1px,transparent_1px)] bg-length:20%_100%">
        {items.map((item, id) => (
          <div key={id} data-cell className="will-change-transform">
            <div className="flex h-full flex-col justify-between p-2.5">
              <div className="relative aspect-4/3 w-full overflow-hidden rounded-lg bg-neutral-100">
                {/* Only the picture is blurred, not the card. The small scale-up
                    hides the soft, see-through edges a blur leaves. */}
                <img
                  src={item.src}
                  alt={item.alt || item.title}
                  draggable={false}
                  decoding="async"
                  style={{
                    filter: "blur(calc(var(--b, 0) * 1px))",
                    transform: "scale(calc(1 + var(--b, 0) * 0.03))",
                  }}
                  className="h-full w-full select-none object-cover object-top"
                />
                <button
                  type="button"
                  onClick={() => setLiked((prev) => ({ ...prev, [item.src]: !prev[item.src] }))}
                  aria-label={`Save ${item.title}`}
                  className="absolute top-2 left-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/90 text-black shadow-sm transition hover:bg-white"
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${liked[item.src] ? "fill-black text-black" : "text-black/80"}`}
                  />
                </button>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 px-0.5 text-[10px] md:text-xs">
                <span className="truncate font-medium text-neutral-900">{item.title}</span>
                <span className="shrink-0 font-semibold text-neutral-900">{item.price}</span>
              </div>

              <div className="mt-0.5 px-0.5 text-[10px] text-neutral-500 md:text-[11px]">
                ★ {item.rating || "4.9"}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});

export default Carousel2;