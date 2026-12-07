"use client";

import { Fragment, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Carousel1, { N } from "@/components/layout/Carousel1";
import Carousel2 from "@/components/layout/Carousel2";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// `src` = photo, `cutout` = the same photo with a transparent background
// (same dimensions). Items without a cutout simply keep their photo on scroll.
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
                className="inline-block opacity-0"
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

export default function HeroSection({
  items = DEFAULT_ITEMS,
  scrollLength = 1.8, // pinned scroll distance, in viewport heights
  className = "",
}) {
  const sectionRef = useRef(null);
  const wipeRef = useRef(null);
  const textBlockRef = useRef(null);
  const descRef = useRef(null);
  const titleRef = useRef(null);
  const c1Ref = useRef(null);
  const c2Ref = useRef(null);
  const busyRef = useRef(false);

  const list = items && items.length >= N ? items.slice(0, N) : DEFAULT_ITEMS;

  const { contextSafe } = useGSAP(
    () => {
      const c1 = c1Ref.current;
      const c2 = c2Ref.current;
      if (!c1 || !c2) return;

      const mm = gsap.matchMedia();

      // Fills the two timelines: `intro` plays on load, `scroll` is pinned + scrubbed
      const build = (intro, scroll) => {
        // Load: five cards jump up while the text types in letter by letter
        c1.addIntro(intro);
        intro.fromTo(
          titleRef.current.querySelectorAll("[data-char]"),
          { opacity: 0, y: 14, filter: "blur(8px)" },
          { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.6, ease: "power2.out", stagger: 0.05, clearProps: "filter" },
          0
        );
        intro.fromTo(
          descRef.current.querySelectorAll("[data-char]"),
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.5, ease: "power2.out", stagger: 0.014 },
          0.1
        );

        // Scroll: soft-edged white panel wipes up, the text gets swallowed,
        // and each carousel adds its own part to the same timeline
        gsap.set(wipeRef.current, { yPercent: 100 });
        scroll.to(wipeRef.current, { yPercent: 0, duration: 1.3, ease: "power2.inOut" }, 0);
        scroll.to(textBlockRef.current, { y: -150, opacity: 0, duration: 0.8, ease: "sine.inOut" }, 0.5);
        c1.addScroll(scroll);
        c2.addScroll(scroll);
        scroll.to({}, { duration: 0.5 }); // short hold before the pin releases
      };

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        build(
          gsap.timeline({ delay: 0.2 }),
          gsap.timeline({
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
          })
        );
      });

      // Reduced motion: build the same timelines, then jump straight to the end
      mm.add("(prefers-reduced-motion: reduce)", () => {
        const intro = gsap.timeline();
        const scroll = gsap.timeline({ defaults: { ease: "none" } });
        build(intro, scroll);
        intro.progress(1);
        scroll.progress(1);
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [scrollLength] }
  );

  // Prev / Next: one shared timeline drives both carousels so they move together
  const go = contextSafe((dir) => {
    if (busyRef.current) return;
    busyRef.current = true;

    const tl = gsap.timeline({
      onComplete: () => {
        busyRef.current = false;
      },
    });
    c1Ref.current.navigate(tl, dir);
    c2Ref.current.navigate(tl, dir);
  });

  return (
    <section
      ref={sectionRef}
      aria-label="Collection hero"
      className={`relative h-screen w-full overflow-hidden bg-[#0a0a0a] text-[#f4f1ee] ${className}`.trim()}
    >
      <style>{FONT_IMPORT}</style>

      {/* White wipe panel: soft leading edge, rises from the bottom on scroll */}
      <div
        ref={wipeRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[calc(100%+0.5rem)] bg-[linear-gradient(to_bottom,rgba(247,246,244,0)_0,#f7f6f4_0.5rem)] will-change-transform"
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

      <Carousel1
        ref={c1Ref}
        items={list}
        onPrev={() => go(-1)}
        onNext={() => go(1)}
      />
      <Carousel2 ref={c2Ref} items={list} />
    </section>
  );
}