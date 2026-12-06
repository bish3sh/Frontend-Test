"use client";

import { Fragment, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowLeft, ArrowRight, Heart } from "lucide-react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const photo = (id) =>
  `https://images.unsplash.com/${id}?w=900&q=80&auto=format&fit=crop`;

// Each item can have an optional `cutout`: the SAME photo with a transparent
// background (PNG/WebP, same dimensions as `src`). On scroll the top carousel
// crossfades from `src` to `cutout`. Items without a cutout keep their photo.
// e.g. { src: "/models/1.jpg", cutout: "/models/1-cutout.png", ... }
const DEFAULT_ITEMS = [
  {
    src: "/images/girl-1.png",
    cutout: "/images/girl-1-no.png",
    alt: "Model in an off-shoulder black gown",
    title: "Noir Enchanté Gown",
    price: "€120",
    rating: "4.9",
  },
  {
    src: "/images/girl-2.png",
    cutout: "/images/girl-2-no.png",
    alt: "Model in a black corset dress",
    title: "Velvet Noir Corset",
    price: "€135",
    rating: "4.8",
  },
  {
    src: "/images/girl-3.png",
    cutout: "/images/girl-3-no.png",
    alt: "Model in a black gown with a slit",
    title: "Midnight Slit Dress",
    price: "€145",
    rating: "5.0",
  },
  {
    src: "/images/girl-4.png",
    cutout: "/images/girl-4-no.png",
    alt: "Model in a short black dress",
    title: "Obsidian Mini Dress",
    price: "€110",
    rating: "4.7",
  },
  {
    src: "/images/girl-5.png",
    cutout: "/images/girl-5-no.png",
    alt: "Model in a structured black dress",
    title: "Sculpted Evening Coat",
    price: "€160",
    rating: "4.9",
  },
];

/*
  Per-slot layout, left -> right.
  w      = relative width (the row is scaled to fill the stage)
  ratio  = height / width
  y      = resting vertical offset in px (positive = lower)
  rotY   = 3D tilt (left slots tilt one way, right slots the other)
  rotZ   = slight roll
  group  = scroll reveal order: 0 = middle, 1 = the two beside it, 2 = the two edges
*/
const LAYOUT = [
  { w: 14, ratio: 1.95, y: 10, rotY: 16, rotZ: -2, group: 2 },
  { w: 16.5, ratio: 1.9, y: -10, rotY: 9, rotZ: -1, group: 1 },
  { w: 21, ratio: 1.58, y: 60, rotY: 0, rotZ: 0, group: 0 },
  { w: 16.5, ratio: 1.9, y: -10, rotY: -9, rotZ: 1, group: 1 },
  { w: 14, ratio: 1.95, y: 10, rotY: -16, rotZ: 2, group: 2 },
];

const N = LAYOUT.length;
const NAV_DURATION = 0.95;

// How much of the stage width the top row fills (desktop) and the height cap in vh.
// Raise FILL for wider cards, raise MAX_H_VH for taller ones.
const FILL = 0.82;
const MAX_H_VH = 42;

const FONT_IMPORT = `@import url('https://fonts.googleapis.com/css2?family=Marcellus&display=swap');`;

const DESC_TEXT =
  "We craft dresses that move with grace and speak with style. From timeless classics to modern silhouettes, made to make every woman feel effortlessly beautiful.";
const TITLE_TEXT = "Designed to make an entrance.";

// Splits text into per-character spans so GSAP can reveal it letter by letter.
// Words stay unbreakable so wrapping looks the same as plain text.
function SplitChars({ text }) {
  const words = text.split(" ");
  return (
    <>
      <span className="sr-only">{text}</span>
      {words.map((word, wi) => (
        <Fragment key={wi}>
          <span aria-hidden="true" className="inline-block whitespace-nowrap">
            {word.split("").map((ch, ci) => (
              <span
                key={ci}
                data-char
                className="inline-block opacity-0 will-change-transform"
              >
                {ch}
              </span>
            ))}
          </span>
          {wi < words.length - 1 && " "}
        </Fragment>
      ))}
    </>
  );
}

// Pixel geometry for every slot, fitted to the stage width
function getSlots(containerW) {
  const vh = window.innerHeight / 100;
  const mobile = window.innerWidth < 768;
  const gap = mobile ? 0 : Math.max(16, containerW * 0.022);
  const fill = mobile ? 1 : FILL;

  const unitsW = LAYOUT.reduce((a, l) => a + l.w, 0);
  const unit = (containerW * fill - gap * (N - 1)) / unitsW;

  const w = LAYOUT.map((l) => l.w * unit);
  let h = LAYOUT.map((l, i) => w[i] * l.ratio);
  // Only heights are capped, so a capped card gets wider instead of shrinking
  const g = Math.min(1, (vh * MAX_H_VH) / Math.max(...h));
  h = h.map((v) => v * g);

  const total = w.reduce((a, b) => a + b, 0) + gap * (N - 1);
  let cursor = -total / 2;

  return LAYOUT.map((l, i) => {
    const x = cursor + w[i] / 2;
    cursor += w[i] + gap;
    return {
      x,
      y: l.y,
      w: w[i],
      h: h[i],
      rotY: l.rotY,
      rotZ: l.rotZ,
      z: 3 - Math.abs(i - 2),
    };
  });
}

// Which slot a given card occupies for a given active index
const slotOf = (cardId, active) => (cardId - active + N) % N;

export default function CircularCarousel({
  items = DEFAULT_ITEMS,
  scrollLength = 1.8,
  className = "",
}) {
  const sectionRef = useRef(null);
  const wipeRef = useRef(null);
  const stageRef = useRef(null);
  const wrapRefs = useRef([]); // top: scroll-entrance + z-order layer
  const poseRefs = useRef([]); // top: slot position / size / tilt layer
  const baseImgRefs = useRef([]); // top: original photo layer
  const cutImgRefs = useRef([]); // top: transparent-bg (cutout) layer
  const cellRefs = useRef([]); // bottom: nav slide layer
  const cellInnerRefs = useRef([]); // bottom: scroll-entrance layer
  const textBlockRef = useRef(null);
  const descRef = useRef(null);
  const titleRef = useRef(null);
  const topStageRef = useRef(null);
  const controlsRef = useRef(null);
  const bottomStripRef = useRef(null);

  const activeRef = useRef(0);
  const busyRef = useRef(false);

  const [likedIds, setLikedIds] = useState({});

  const list =
    items && items.length >= N ? items.slice(0, N) : DEFAULT_ITEMS;

  const toggleLike = (id) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Snap every top card to the slot it belongs in (no animation)
  const applyPose = (active) => {
    if (!stageRef.current) return;
    const slots = getSlots(stageRef.current.clientWidth);
    poseRefs.current.forEach((el, id) => {
      if (!el) return;
      const s = slots[slotOf(id, active)];
      gsap.set(wrapRefs.current[id], { zIndex: s.z });
      gsap.set(el, {
        xPercent: -50,
        yPercent: -50,
        x: s.x,
        y: s.y,
        width: s.w,
        height: s.h,
        rotationY: s.rotY,
        rotationZ: s.rotZ,
        transformPerspective: 1400,
        transformOrigin: "50% 50%",
        force3D: true,
      });
    });
  };

  // Snap every bottom cell to its slot. Cells sit in a 5-column grid in card
  // order, so the offset is just (slot - own column) * column width.
  const applyStrip = (active) => {
    const first = cellRefs.current[0];
    if (!first) return;
    const cw = first.offsetWidth;
    cellRefs.current.forEach((el, id) => {
      if (!el) return;
      gsap.set(el, { x: (slotOf(id, active) - id) * cw });
    });
  };

  const { contextSafe } = useGSAP(
    () => {
      const wraps = wrapRefs.current.filter(Boolean);
      const inners = cellInnerRefs.current.filter(Boolean);
      if (wraps.length !== N || inners.length !== N) return;

      applyPose(activeRef.current);
      applyStrip(activeRef.current);

      const onResize = () => {
        applyPose(activeRef.current);
        applyStrip(activeRef.current);
      };
      window.addEventListener("resize", onResize);

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set(wraps, { transformPerspective: 1400, force3D: true });
        gsap.set(controlsRef.current, { autoAlpha: 0, y: 12 });
        gsap.set(bottomStripRef.current, { opacity: 0, yPercent: 100 });
        gsap.set(inners, { opacity: 0, y: 70 });
        gsap.set(wipeRef.current, { yPercent: 100 });

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: () => `+=${window.innerHeight * scrollLength}`,
            pin: true,
            scrub: 1.35,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        // Phase 1 (no scroll): the five cards jump up on load,
        // middle -> neighbours -> edges, on a normal time-based timeline.
        const intro = gsap.timeline({ delay: 0.2 });
        [0, 1, 2].forEach((group) => {
          const targets = wraps.filter((_, i) => LAYOUT[i].group === group);
          intro.fromTo(
            targets,
            { y: 240, opacity: 0, rotationX: 12 },
            {
              y: 0,
              opacity: 1,
              rotationX: 0,
              duration: 1.1,
              ease: "power3.out",
            },
            group * 0.4
          );
        });

        // Text reveal: letters show up one by one while the first card rises
        const titleChars = titleRef.current.querySelectorAll("[data-char]");
        const descChars = descRef.current.querySelectorAll("[data-char]");
        intro.fromTo(
          titleChars,
          { opacity: 0, y: 14, filter: "blur(8px)" },
          {
            opacity: 1,
            y: 0,
            filter: "blur(0px)",
            duration: 0.6,
            ease: "power2.out",
            stagger: 0.05,
            clearProps: "filter",
          },
          0
        );
        intro.fromTo(
          descChars,
          { opacity: 0, y: 8, filter: "blur(6px)" },
          {
            opacity: 1,
            y: 0,
            filter: "blur(0px)",
            duration: 0.5,
            ease: "power2.out",
            stagger: 0.014,
            clearProps: "filter",
          },
          0.1
        );

        // Phase 2 (scroll): everything below is scrubbed, starting at scroll 0.
        // A soft-edged white panel wipes up from the bottom.
        const p2 = 0;

        tl.to(
          wipeRef.current,
          { yPercent: 0, duration: 1.3, ease: "power2.inOut" },
          p2
        );

        // Photo -> transparent cutout crossfade on the top cards, starting as
        // the white panel passes behind them. The cutout fades in first so the
        // model never dims mid-fade, then the photo (and card colour) dissolve.
        const cutIds = [];
        cutImgRefs.current.forEach((el, i) => el && cutIds.push(i));
        if (cutIds.length) {
          const cuts = cutIds.map((i) => cutImgRefs.current[i]);
          const bases = cutIds.map((i) => baseImgRefs.current[i]);
          const poses = cutIds.map((i) => poseRefs.current[i]);

          tl.to(
            cuts,
            {
              opacity: 1,
              duration: 0.5,
              ease: "power1.out",
              stagger: { each: 0.08, from: "center" },
            },
            p2 + 0.5
          );
          tl.to(
            bases,
            {
              opacity: 0,
              duration: 0.6,
              ease: "power1.inOut",
              stagger: { each: 0.08, from: "center" },
            },
            p2 + 0.7
          );
          tl.to(
            poses,
            {
              backgroundColor: "rgba(21,23,26,0)",
              duration: 0.6,
              ease: "power1.inOut",
              stagger: { each: 0.08, from: "center" },
            },
            p2 + 0.7
          );
        }

        // Headline + description get swallowed as the white reaches them
        tl.to(
          textBlockRef.current,
          { y: -150, opacity: 0, duration: 0.8, ease: "sine.inOut" },
          p2 + 0.5
        );

        // Carousel glides up into the text slot
        tl.to(
          topStageRef.current,
          {
            y: () => -Math.round(window.innerHeight * 0.17),
            duration: 1.0,
            ease: "sine.inOut",
          },
          p2 + 0.3
        );

        // Product strip rises...
        tl.to(
          bottomStripRef.current,
          { yPercent: 0, opacity: 1, duration: 1.0, ease: "sine.out" },
          p2 + 0.45
        );

        // ...and its five cards jump up the same way: middle -> neighbours -> edges
        [0, 1, 2].forEach((group) => {
          const targets = inners.filter((_, i) => LAYOUT[i].group === group);
          tl.to(
            targets,
            { y: 0, opacity: 1, duration: 0.7, ease: "power2.out" },
            p2 + 0.65 + group * 0.25
          );
        });

        tl.to(
          controlsRef.current,
          { autoAlpha: 1, y: 0, duration: 0.6, ease: "sine.out" },
          p2 + 0.9
        );

        tl.to({}, { duration: 0.5 });
      });

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(wipeRef.current, { yPercent: 0 });
        gsap.set(textBlockRef.current, { opacity: 0, y: -150 });
        gsap.set(topStageRef.current, {
          y: -Math.round(window.innerHeight * 0.17),
        });
        gsap.set(controlsRef.current, { autoAlpha: 1, y: 0 });
        gsap.set(bottomStripRef.current, { yPercent: 0, opacity: 1 });
        gsap.set(wraps, { opacity: 1, y: 0 });
        gsap.set(inners, { opacity: 1, y: 0 });
        gsap.set(sectionRef.current.querySelectorAll("[data-char]"), { opacity: 1 });
        cutImgRefs.current.forEach((el, i) => {
          if (!el) return;
          gsap.set(el, { opacity: 1 });
          gsap.set(baseImgRefs.current[i], { opacity: 0 });
          gsap.set(poseRefs.current[i], { backgroundColor: "rgba(21,23,26,0)" });
        });
      });

      return () => {
        window.removeEventListener("resize", onResize);
        mm.revert();
      };
    },
    { scope: sectionRef, dependencies: [scrollLength] }
  );

  // Smooth navigation. Both rows animate the same way: every card travels to
  // its neighbouring slot, and the card that falls off one end re-enters from
  // the other end. The top row also morphs size, tilt and height on the way.
  const go = contextSafe((dir) => {
    if (busyRef.current || !stageRef.current) return;
    busyRef.current = true;

    const slots = getSlots(stageRef.current.clientWidth);
    const from = activeRef.current;
    const to = (from + dir + N) % N;
    activeRef.current = to;

    const shift = window.innerWidth * 0.08;
    const outDur = NAV_DURATION * 0.4;
    const inDur = NAV_DURATION * 0.6;
    const out = dir > 0 ? -1 : 1; // direction the wrapping card leaves in

    const tl = gsap.timeline({
      onComplete: () => {
        busyRef.current = false;
      },
    });

    // ---- Top row ----
    poseRefs.current.forEach((el, id) => {
      if (!el) return;
      const wrap = wrapRefs.current[id];
      const oldSlot = slotOf(id, from);
      const newSlot = slotOf(id, to);
      const s = slots[newSlot];
      const wrapped = Math.abs(newSlot - oldSlot) > 1;

      if (!wrapped) {
        tl.to(
          el,
          {
            x: s.x,
            y: s.y,
            width: s.w,
            height: s.h,
            rotationY: s.rotY,
            rotationZ: s.rotZ,
            duration: NAV_DURATION,
            ease: "power3.inOut",
          },
          0
        );
        tl.set(wrap, { zIndex: s.z }, NAV_DURATION / 2);
      } else {
        const currentX = gsap.getProperty(el, "x");
        tl.to(
          el,
          { x: currentX + out * shift, opacity: 0, duration: outDur, ease: "power2.in" },
          0
        );
        tl.set(
          el,
          {
            x: s.x - out * shift,
            y: s.y,
            width: s.w,
            height: s.h,
            rotationY: s.rotY,
            rotationZ: s.rotZ,
          },
          outDur
        );
        tl.set(wrap, { zIndex: s.z }, outDur);
        tl.to(el, { x: s.x, opacity: 1, duration: inDur, ease: "power3.out" }, outDur);
      }
    });

    // ---- Bottom row ----
    const first = cellRefs.current[0];
    if (first) {
      const cw = first.offsetWidth;
      cellRefs.current.forEach((el, id) => {
        if (!el) return;
        const oldSlot = slotOf(id, from);
        const newSlot = slotOf(id, to);
        const targetX = (newSlot - id) * cw;
        const wrapped = Math.abs(newSlot - oldSlot) > 1;

        if (!wrapped) {
          tl.to(el, { x: targetX, duration: NAV_DURATION, ease: "power3.inOut" }, 0);
        } else {
          const currentX = gsap.getProperty(el, "x");
          tl.to(
            el,
            { x: currentX + out * cw * 0.4, opacity: 0, duration: outDur, ease: "power2.in" },
            0
          );
          tl.set(el, { x: targetX - out * cw * 0.4 }, outDur);
          tl.to(el, { x: targetX, opacity: 1, duration: inDur, ease: "power3.out" }, outDur);
        }
      });
    }
  });

  return (
    <section
      ref={sectionRef}
      aria-label="Collection carousel"
      className={`relative h-screen w-full overflow-hidden bg-[#0a0a0a] text-[#f4f1ee] ${className}`.trim()}
    >
      <style>{FONT_IMPORT}</style>

      {/* White wipe panel: soft leading edge, rises from the bottom on scroll */}
      <div
        ref={wipeRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[calc(100%+7rem)] bg-[linear-gradient(to_bottom,rgba(247,246,244,0)_0,#f7f6f4_7rem)] will-change-transform"
      />

      {/* Description & Headline: sits just below the fixed navbar */}
      <div
        ref={textBlockRef}
        className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-start justify-between gap-4 px-6 pt-24 md:flex-row md:px-14 md:pt-26"
      >
        <div
          ref={descRef}
          className="max-w-[34ch] font-['Marcellus',Georgia,serif] text-sm italic leading-relaxed opacity-80 lg:text-base"
        >
          <SplitChars text={DESC_TEXT} />
        </div>

        <div
          ref={titleRef}
          className="max-w-[14ch] font-['Marcellus',Georgia,serif] text-2xl font-normal uppercase leading-[1.1] tracking-wide md:text-right md:text-4xl lg:text-5xl"
        >
          <SplitChars text={TITLE_TEXT} />
        </div>
      </div>

      {/* Upper Carousel Stage */}
      <div
        ref={topStageRef}
        className="absolute inset-x-0 top-0 flex h-[76vh] flex-col justify-end px-6 pt-48 md:px-14 md:pt-56"
      >
        <div ref={stageRef} className="relative flex-1 perspective:1400px">
          {list.map((item, id) => (
            <div
              key={`card-${id}`}
              ref={(el) => {
                wrapRefs.current[id] = el;
              }}
              className="absolute left-1/2 top-1/2 h-0 w-0 opacity-0 will-change-transform"
            >
              <div
                ref={(el) => {
                  poseRefs.current[id] = el;
                }}
                className="absolute left-0 top-0 overflow-hidden rounded-[18px] bg-[#15171a] will-change-transform backface-visibility:hidden"
              >
                <img
                  ref={(el) => {
                    baseImgRefs.current[id] = el;
                  }}
                  src={item.src}
                  alt={item.alt || ""}
                  draggable={false}
                  className="absolute inset-0 block h-full w-full select-none object-cover object-top [-webkit-user-drag:none]"
                />
                {item.cutout && (
                  <img
                    ref={(el) => {
                      cutImgRefs.current[id] = el;
                    }}
                    src={item.cutout}
                    alt=""
                    aria-hidden="true"
                    loading="eager"
                    draggable={false}
                    className="absolute inset-0 block h-full w-full select-none object-cover object-top opacity-0 [-webkit-user-drag:none]"
                  />
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Right-aligned Prev / Next Navigation Buttons */}
        <div
          ref={controlsRef}
          className="mt-5 flex items-center justify-end gap-2.5"
        >
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous dress"
            className="flex h-9 w-12 cursor-pointer items-center justify-center rounded-full border border-black/25 bg-white text-black transition-colors hover:border-black hover:bg-black hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 stroke-[1.75]" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next dress"
            className="flex h-9 w-12 cursor-pointer items-center justify-center rounded-full border border-black/25 bg-white text-black transition-colors hover:border-black hover:bg-black hover:text-white"
          >
            <ArrowRight className="h-4 w-4 stroke-[1.75]" />
          </button>
        </div>
      </div>

      {/* Bottom Linked Product Strip: cells stay in card order and are slid into
          their slots with GSAP, so they animate exactly like the top row. */}
      <div
        ref={bottomStripRef}
        className="absolute inset-x-0 bottom-0 z-20 overflow-hidden border-t border-black/10 bg-white text-black"
      >
        <div className="grid grid-cols-5 bg-[linear-gradient(to_right,rgba(0,0,0,0.1)_1px,transparent_1px)] bg-length:20%_100%">
          {list.map((item, id) => {
            const isLiked = Boolean(likedIds[item.src]);
            return (
              <div
                key={`product-${id}`}
                ref={(el) => {
                  cellRefs.current[id] = el;
                }}
                className="will-change-transform"
              >
                <div
                  ref={(el) => {
                    cellInnerRefs.current[id] = el;
                  }}
                  className="flex h-full flex-col justify-between p-2.5"
                >
                  <div className="relative aspect-4/3 w-full overflow-hidden rounded-lg bg-neutral-100">
                    <img
                      src={item.src}
                      alt={item.alt || item.title}
                      draggable={false}
                      className="h-full w-full select-none object-cover object-top"
                    />
                    <button
                      type="button"
                      onClick={() => toggleLike(item.src)}
                      aria-label={`Save ${item.title}`}
                      className="absolute top-2 left-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/90 text-black shadow-sm transition hover:bg-white"
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${
                          isLiked ? "fill-black text-black" : "text-black/80"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2 px-0.5 text-[10px] md:text-xs">
                    <span className="truncate font-medium text-neutral-900">
                      {item.title}
                    </span>
                    <span className="shrink-0 font-semibold text-neutral-900">
                      {item.price}
                    </span>
                  </div>

                  <div className="mt-0.5 px-0.5 text-[10px] text-neutral-500 md:text-[11px]">
                    ★ {item.rating || "4.9"}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}