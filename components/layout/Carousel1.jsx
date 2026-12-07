"use client";

import { forwardRef, useImperativeHandle, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowLeft, ArrowRight } from "lucide-react";

gsap.registerPlugin(useGSAP);

/*
  One entry per slot, left -> right.
  w      = relative width (the row is scaled to fill the stage)
  ratio  = height / width
  y      = resting vertical offset in px (positive = lower)
  rotY   = 3D tilt, rotZ = slight roll
  group  = reveal order: 0 = middle, 1 = beside the middle, 2 = edges
  blur   = blur strength in % for that slot (0 = sharp middle, 10 = beside it, 20 = corners)
*/
export const LAYOUT = [
  { w: 14, ratio: 1.95, y: 10, rotY: 16, rotZ: -2, group: 2, blur: 20 },
  { w: 16.5, ratio: 1.9, y: -10, rotY: 9, rotZ: -1, group: 1, blur: 10 },
  { w: 21, ratio: 1.58, y: 60, rotY: 0, rotZ: 0, group: 0, blur: 0 },
  { w: 16.5, ratio: 1.9, y: -10, rotY: -9, rotZ: 1, group: 1, blur: 10 },
  { w: 14, ratio: 1.95, y: 10, rotY: -16, rotZ: 2, group: 2, blur: 20 },
];

export const N = LAYOUT.length;
const NAV_DURATION = 0.95;
const FILL = 0.82; // share of the stage width the row fills (raise = wider cards)
const MAX_H_VH = 42; // card height cap in vh (raise = taller cards)

// Blur is stored per slot, so a card sharpens/softens as it moves between slots.
// 1% of blur = 0.2px, so 10% -> 2px and 20% -> 4px. Change to taste.
const BLUR_PX_PER_PERCENT = 0.2;
export const blurPx = (slot) => LAYOUT[slot].blur * BLUR_PX_PER_PERCENT;

// Slot a card occupies when `active` is the first card
export const slotOf = (card, active) => (card - active + N) % N;

// Split elements into [middle], [beside the middle], [edges]
export const byGroup = (els) =>
  [0, 1, 2].map((g) => els.filter((_, i) => LAYOUT[i].group === g));

/*
  Move `el` to `target` on timeline `tl`. A card that wraps around (jumps from
  one end of the row to the other) exits one side and re-enters from the other.
  Shared by both carousels so they move identically.
*/
export function travel(tl, el, { from, to, dir, target, shift }) {
  if (Math.abs(to - from) <= 1) {
    tl.to(el, { ...target, duration: NAV_DURATION, ease: "power3.inOut" }, 0);
    return;
  }
  const out = dir > 0 ? -1 : 1;
  const { x, ...rest } = target;
  const outDur = NAV_DURATION * 0.4;
  const inDur = NAV_DURATION * 0.6;
  tl.to(
    el,
    { x: gsap.getProperty(el, "x") + out * shift, opacity: 0, duration: outDur, ease: "power2.in" },
    0
  )
    .set(el, { ...rest, x: x - out * shift }, outDur)
    .to(el, { x, opacity: 1, duration: inDur, ease: "power3.out" }, outDur);
}

// Pixel geometry (as GSAP props) for every slot, fitted to the stage width
function getSlots(stageW) {
  const mobile = window.innerWidth < 768;
  const gap = mobile ? 0 : Math.max(16, stageW * 0.022);
  const units = LAYOUT.reduce((sum, l) => sum + l.w, 0);
  const unit = (stageW * (mobile ? 1 : FILL) - gap * (N - 1)) / units;

  // Only heights are capped, so a capped card gets wider instead of shrinking
  const heights = LAYOUT.map((l) => l.w * unit * l.ratio);
  const shrink = Math.min(1, (window.innerHeight * MAX_H_VH) / 100 / Math.max(...heights));

  let left = -(units * unit + gap * (N - 1)) / 2;
  return LAYOUT.map((l, i) => {
    const width = l.w * unit;
    const slot = {
      x: left + width / 2,
      y: l.y,
      width,
      height: heights[i] * shrink,
      "--ry": l.rotY, // tilt (deg), applied by the card's CSS transform
      "--rz": l.rotZ,
      z: 3 - Math.abs(i - 2), // stacking order, centre on top
      "--b": blurPx(i), // this slot's blur in px, read by the card's CSS filter
    };
    left += width + gap;
    return slot;
  });
}

/*
  Top carousel: tilted photo cards + Prev/Next buttons.
  HeroSection owns the timelines; this component adds its part through the ref:
    addIntro(tl)         cards jump up on load
    addScroll(tl)        glide up, photo -> cutout crossfade, buttons appear
    navigate(tl, dir)    move every card to its neighbouring slot
*/
const Carousel1 = forwardRef(function Carousel1({ items, onPrev, onNext }, ref) {
  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const controlsRef = useRef(null);
  const active = useRef(0);

  const q = (selector) => [...rootRef.current.querySelectorAll(selector)];
  const getStageSlots = () => getSlots(stageRef.current.clientWidth);

  // Snap every card to its slot (no animation)
  const layout = () => {
    const slots = getStageSlots();
    q("[data-pose]").forEach((pose, id) => {
      const { z, ...props } = slots[slotOf(id, active.current)];
      gsap.set(pose.parentElement, { zIndex: z });
      gsap.set(pose, { xPercent: -50, yPercent: -50, force3D: true, ...props });
    });
  };

  useGSAP(
    () => {
      layout();
      window.addEventListener("resize", layout);
      return () => window.removeEventListener("resize", layout);
    },
    { scope: rootRef }
  );

  useImperativeHandle(ref, () => ({
    addIntro(tl, at = 0) {
      const wraps = q("[data-wrap]");
      gsap.set(wraps, { transformPerspective: 1400 });
      byGroup(wraps).forEach((targets, group) => {
        tl.fromTo(
          targets,
          { y: 240, opacity: 0, rotationX: 12 },
          { y: 0, opacity: 1, rotationX: 0, duration: 1.1, ease: "power3.out" },
          at + group * 0.4
        );
      });
    },

    addScroll(tl, at = 0) {
      gsap.set(controlsRef.current, { autoAlpha: 0, y: 12 });

      // Whole carousel glides up into the text slot
      tl.to(
        rootRef.current,
        { y: () => -Math.round(window.innerHeight * 0.17), duration: 1, ease: "sine.inOut" },
        at + 0.3
      );

      // Photo -> transparent cutout. The cutout fades in first so the model
      // never dims mid-fade, then the photo and the card colour dissolve.
      const cuts = q("[data-cut]");
      if (cuts.length) {
        const poses = cuts.map((cut) => cut.parentElement);
        const photos = poses.map((pose) => pose.querySelector("[data-photo]"));
        const stagger = { each: 0.08, from: "center" };
        tl.to(cuts, { opacity: 1, duration: 0.5, ease: "power1.out", stagger }, at + 0.5)
          .to(photos, { opacity: 0, duration: 0.6, ease: "power1.inOut", stagger }, at + 0.7)
          .to(poses, { backgroundColor: "rgba(21,23,26,0)", duration: 0.6, ease: "power1.inOut", stagger }, at + 0.7);
      }

      // Two scroll-driven dials on the root, read by every card's CSS:
      //   --t (0 -> 1) straightens the tilt as the product strip appears
      //   --k (0 -> 1) fades in the side/corner blur once the strip is up
      // Tilt and blur are stored per slot (--ry/--rz/--b), so they keep working
      // after Prev/Next moves cards to different slots.
      gsap.set(rootRef.current, { "--t": 0, "--k": 0 });
      tl.to(rootRef.current, { "--t": 1, duration: 0.9, ease: "power2.inOut" }, at + 0.5);
      tl.to(rootRef.current, { "--k": 1, duration: 0.7, ease: "power1.inOut" }, at + 1.1);

      tl.to(controlsRef.current, { autoAlpha: 1, y: 0, duration: 0.6, ease: "sine.out" }, at + 0.9);
    },

    navigate(tl, dir) {
      const from = active.current;
      const to = (from + dir + N) % N;
      active.current = to;

      const slots = getStageSlots();
      q("[data-pose]").forEach((pose, id) => {
        const { z, ...target } = slots[slotOf(id, to)];
        travel(tl, pose, {
          from: slotOf(id, from),
          to: slotOf(id, to),
          dir,
          target,
          shift: window.innerWidth * 0.08,
        });
        tl.set(pose.parentElement, { zIndex: z }, NAV_DURATION / 2);
      });
    },
  }));

  return (
    <div
      ref={rootRef}
      className="absolute inset-x-0 top-0 flex h-[76vh] flex-col justify-end px-6 pt-48 md:px-14 md:pt-56"
    >
      <div ref={stageRef} className="relative flex-1 perspective:1400px">
        {items.map((item, id) => (
          <div
            key={id}
            data-wrap
            className="absolute left-1/2 top-1/2 h-0 w-0 opacity-0"
          >
            {/* data-pose: GSAP moves/sizes it. data-tilt: CSS tilts + blurs it. */}
            <div data-pose className="absolute left-0 top-0 will-change-transform">
              <div
                data-tilt
                style={{
                  transform:
                    "perspective(1400px) rotate(calc(var(--ry, 0) * (1 - var(--t, 0)) * 1deg)) rotateZ(calc(var(--rz, 0) * (1 - var(--t, 0)) * 1deg))",
                  filter: "blur(calc(var(--b, 0) * var(--k, 0) * 1px))",
                }}
                className="absolute inset-0 overflow-hidden rounded-[18px] bg-[#15171a] backface-visibility:hidden"
              >
                <img
                  data-photo
                  src={item.src}
                  alt={item.alt || ""}
                  draggable={false}
                  decoding="async"
                  className="absolute inset-0 block h-full w-full select-none object-cover object-top [-webkit-user-drag:none]"
                />
                {item.cutout && (
                  <img
                    data-cut
                    src={item.cutout}
                    alt=""
                    aria-hidden="true"
                    loading="eager"
                    decoding="async"
                    draggable={false}
                    className="absolute inset-0 block h-full w-full select-none object-cover object-top opacity-0 [-webkit-user-drag:none]"
                  />
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div ref={controlsRef} className="mt-5 flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onPrev}
          aria-label="Previous dress"
          className="flex h-9 w-12 cursor-pointer items-center justify-center rounded-full border border-black/25 bg-white text-black transition-colors hover:border-black hover:bg-black hover:text-white"
        >
          <ArrowLeft className="h-4 w-4 stroke-[1.75]" />
        </button>
        <button
          type="button"
          onClick={onNext}
          aria-label="Next dress"
          className="flex h-9 w-12 cursor-pointer items-center justify-center rounded-full border border-black/25 bg-white text-black transition-colors hover:border-black hover:bg-black hover:text-white"
        >
          <ArrowRight className="h-4 w-4 stroke-[1.75]" />
        </button>
      </div>
    </div>
  );
});

export default Carousel1;