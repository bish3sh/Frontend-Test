"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowLeft, ArrowRight, Heart } from "lucide-react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const photo = (id) =>
  `https://images.unsplash.com/${id}?w=900&q=80&auto=format&fit=crop`;

const DEFAULT_ITEMS = [
  {
    src: photo("photo-1509631179647-0177331693ae"),
    alt: "Model in an off-shoulder black gown",
    title: "Noir Enchanté Gown",
    price: "€120",
    rating: "4.9",
  },
  {
    src: photo("photo-1524504388940-b1c1722653e1"),
    alt: "Model in a black corset dress",
    title: "Velvet Noir Corset",
    price: "€135",
    rating: "4.8",
  },
  {
    src: photo("photo-1485968579580-b6d095142e6e"),
    alt: "Model in a black gown with a slit",
    title: "Midnight Slit Dress",
    price: "€145",
    rating: "5.0",
  },
  {
    src: photo("photo-1487958449943-2429e8be8625"),
    alt: "Model in a short black dress",
    title: "Obsidian Mini Dress",
    price: "€110",
    rating: "4.7",
  },
  {
    src: photo("photo-1496747611176-843222e1e57c"),
    alt: "Model in a structured black dress",
    title: "Sculpted Evening Coat",
    price: "€160",
    rating: "4.9",
  },
];

/*
  Per-card layout, left -> right.
  w      = width in vw
  ratio  = height / width
  y      = final vertical offset in px (positive = lower)
  rotY   = 3D tilt (left cards tilt one way, right cards the other)
  rotZ   = slight roll
  group  = reveal order: 0 = middle, 1 = the two beside it, 2 = the two edges
*/
const LAYOUT = [
  { w: 14, ratio: 1.95, y: 10, rotY: 16, rotZ: -2, group: 2 },
  { w: 16.5, ratio: 1.9, y: -10, rotY: 9, rotZ: -1, group: 1 },
  { w: 21, ratio: 1.58, y: 60, rotY: 0, rotZ: 0, group: 0 },
  { w: 16.5, ratio: 1.9, y: -10, rotY: -9, rotZ: 1, group: 1 },
  { w: 14, ratio: 1.95, y: 10, rotY: -16, rotZ: 2, group: 2 },
];

const FONT_IMPORT = `@import url('https://fonts.googleapis.com/css2?family=Marcellus&display=swap');`;

export default function CircularCarousel({
  items = DEFAULT_ITEMS,
  scrollLength = 3.2,
  className = "",
}) {
  const sectionRef = useRef(null);
  const cardRefs = useRef([]);
  const textBlockRef = useRef(null);
  const topStageRef = useRef(null);
  const controlsRef = useRef(null);
  const bottomStripRef = useRef(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [likedIds, setLikedIds] = useState({});

  const list =
    items && items.length >= LAYOUT.length
      ? items.slice(0, LAYOUT.length)
      : DEFAULT_ITEMS;

  // Rotate both the top stage and bottom product strip together
  const orderedList = list.map(
    (_, idx) => list[(activeIndex + idx) % list.length]
  );

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + list.length) % list.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % list.length);
  };

  const toggleLike = (id) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  useGSAP(
    () => {
      const cards = cardRefs.current.filter(Boolean);
      if (cards.length !== LAYOUT.length) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        cards.forEach((card, i) => {
          gsap.set(card, {
            transformPerspective: 1400,
            transformOrigin: "50% 50%",
            rotationY: LAYOUT[i].rotY,
            rotationZ: LAYOUT[i].rotZ,
            force3D: true,
          });
        });

        gsap.set([controlsRef.current, bottomStripRef.current], {
          force3D: true,
        });
        gsap.set(controlsRef.current, { opacity: 0, y: 12 });
        gsap.set(bottomStripRef.current, { opacity: 0, yPercent: 100 });

        const tl = gsap.timeline({
          // Linear easing inside scrub timelines prevents jerky speed-ups/slow-downs
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: () => `+=${window.innerHeight * scrollLength}`,
            pin: true,
            // Slightly higher scrub value smooths out wheel/trackpad steps
            scrub: 1.35,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        // Phase 1: Staggered 5-card entrance below the description text
        [0, 1, 2].forEach((group) => {
          const indexes = LAYOUT.map((l, i) => (l.group === group ? i : -1)).filter(
            (i) => i >= 0
          );
          tl.fromTo(
            indexes.map((i) => cards[i]),
            {
              y: (idx) => LAYOUT[indexes[idx]].y + 240,
              opacity: 0,
              rotationX: 12,
            },
            {
              y: (idx) => LAYOUT[indexes[idx]].y,
              opacity: 1,
              rotationX: 0,
              duration: 1.1,
              ease: "power2.out",
            },
            group * 0.75
          );
        });

        // Phase 2: Smooth black -> white shift, text fade/slide up,
        // top carousel glide up, nav buttons reveal, and bottom strip rise
        const phase2Start = 2.65;

        tl.to(
          sectionRef.current,
          {
            backgroundColor: "#f7f6f4",
            color: "#111111",
            duration: 1.0,
            ease: "sine.inOut",
          },
          phase2Start
        );

        tl.to(
          textBlockRef.current,
          {
            y: -150,
            opacity: 0,
            duration: 0.85,
            ease: "sine.inOut",
          },
          phase2Start
        );

        tl.to(
          topStageRef.current,
          {
            y: () => -Math.round(window.innerHeight * 0.17),
            duration: 1.0,
            ease: "sine.inOut",
          },
          phase2Start
        );

        tl.to(
          controlsRef.current,
          {
            opacity: 1,
            y: 0,
            duration: 0.65,
            ease: "sine.out",
          },
          phase2Start + 0.35
        );

        tl.to(
          bottomStripRef.current,
          {
            yPercent: 0,
            opacity: 1,
            duration: 1.0,
            ease: "sine.out",
          },
          phase2Start + 0.1
        );

        tl.to({}, { duration: 0.5 });
      });

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(sectionRef.current, {
          backgroundColor: "#f7f6f4",
          color: "#111111",
        });
        gsap.set(textBlockRef.current, { opacity: 0, y: -150 });
        gsap.set(topStageRef.current, {
          y: -Math.round(window.innerHeight * 0.17),
        });
        gsap.set(controlsRef.current, { opacity: 1, y: 0 });
        gsap.set(bottomStripRef.current, { yPercent: 0, opacity: 1 });
        cards.forEach((card, i) => {
          gsap.set(card, {
            y: LAYOUT[i].y,
            opacity: 1,
            rotationY: LAYOUT[i].rotY,
            rotationZ: LAYOUT[i].rotZ,
          });
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [scrollLength] }
  );

  return (
    <section
      ref={sectionRef}
      aria-label="Collection carousel"
      className={`relative h-screen w-full overflow-hidden bg-[#0a0a0a] text-[#f4f1ee] ${className}`.trim()}
    >
      <style>{FONT_IMPORT}</style>

      {/* Description & Headline: sits just below the fixed navbar */}
      <div
        ref={textBlockRef}
        className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-start justify-between gap-4 px-6 pt-24 md:flex-row md:px-14 md:pt-26"
      >
        <div className="max-w-[34ch] font-['Marcellus',Georgia,serif] text-sm italic leading-relaxed opacity-80 lg:text-base">
          We craft dresses that move with grace and speak with style. From
          timeless classics to modern silhouettes, made to make every woman feel
          effortlessly beautiful.
        </div>

        <div className="max-w-[14ch] font-['Marcellus',Georgia,serif] text-2xl font-normal uppercase leading-[1.1] tracking-wide md:text-right md:text-4xl lg:text-5xl">
          Designed to make an entrance.
        </div>
      </div>

      {/* Upper Carousel Stage: starts below the text, then shifts up into the text slot */}
      <div
        ref={topStageRef}
        className="absolute inset-x-0 top-0 flex h-[76vh] flex-col justify-end px-6 pt-48 md:px-14 md:pt-56"
      >
        <div className="flex flex-1 items-center justify-center gap-[1.6vw] [perspective:1400px] max-md:gap-0">
          {orderedList.map((item, i) => (
            <div
              key={`slot-${i}`}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className="flex-none overflow-hidden rounded-[22px] bg-[#15171a] opacity-0 will-change-transform [backface-visibility:hidden] max-h-[40vh] max-md:-mx-[3vw] max-md:rounded-[14px]"
              style={{
                width: `${LAYOUT[i].w}vw`,
                aspectRatio: `${1 / LAYOUT[i].ratio}`,
              }}
            >
              <img
                src={item.src}
                alt={item.alt || ""}
                draggable={false}
                className="block h-full w-full select-none object-cover [-webkit-user-drag:none]"
              />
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
            onClick={handlePrev}
            aria-label="Previous dress"
            className="flex h-9 w-12 cursor-pointer items-center justify-center rounded-full border border-black/25 bg-white text-black transition-colors hover:border-black hover:bg-black hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 stroke-[1.75]" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next dress"
            className="flex h-9 w-12 cursor-pointer items-center justify-center rounded-full border border-black/25 bg-white text-black transition-colors hover:border-black hover:bg-black hover:text-white"
          >
            <ArrowRight className="h-4 w-4 stroke-[1.75]" />
          </button>
        </div>
      </div>

      {/* Bottom Linked Product Strip: rises from bottom to top */}
      <div
        ref={bottomStripRef}
        className="absolute inset-x-0 bottom-0 z-20 border-t border-black/10 bg-white text-black"
      >
        <div className="grid grid-cols-2 divide-x divide-black/10 sm:grid-cols-3 lg:grid-cols-5">
          {orderedList.map((item, i) => {
            const isLiked = Boolean(likedIds[item.src]);
            return (
              <div
                key={`product-slot-${i}`}
                className="flex flex-col justify-between p-2.5 transition-colors hover:bg-black/[0.02]"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-neutral-100">
                  <img
                    src={item.src}
                    alt={item.alt || item.title}
                    draggable={false}
                    className="h-full w-full select-none object-cover"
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

                <div className="mt-2 flex items-center justify-between gap-2 px-0.5 text-xs">
                  <span className="truncate font-medium text-neutral-900">
                    {item.title}
                  </span>
                  <span className="shrink-0 font-semibold text-neutral-900">
                    {item.price}
                  </span>
                </div>

                <div className="mt-0.5 px-0.5 text-[11px] text-neutral-500">
                  ★ {item.rating || "4.9"}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}