"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Search, ShoppingBag, Mail } from "lucide-react";



export default function Navbar({
  onSearchClick,
  onCartClick,
  cartCount = 0,
}) {
  
const [isLightBg, setIsLightBg] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const threshold = window.innerHeight * 0.9;
      setIsLightBg(window.scrollY >= threshold);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);


  return (
    <nav className="fixed top-0 z-50 w-full transition-colors duration-500 bg-transparent text-white">
      <div className="mx-auto flex h-20 max-w-9xl items-center justify-between px-6 md:px-14">
        {/* Left: Brand Logo */}
        <Link
          href="/"
          className={`font-serif text-2xl tracking-[0.2em] uppercase transition-colors duration-500 hover:opacity-80 md:text-3xl ${
            isLightBg ? "text-black" : "text-white"
          }`}
        >
          ZEVANA
        </Link>

        {/* Right: Search, Cart & Pill Contact */}
        <div className="flex items-center gap-3">
          {/* Search Button */}
          <button
            type="button"
            onClick={onSearchClick}
            aria-label="Search"
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-black border border-white/25 bg-white/0.02 text-white/90 transition-all duration-300 hover:border-white/60 hover:bg-white/10"
          >
            <Search className="h-4 w-4 stroke-[1.75]" />
          </button>

          {/* Cart Button */}
          <button
            type="button"
            onClick={onCartClick}
            aria-label="Shopping cart"
            className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-black border border-white/25 bg-white/0.02 text-white/90 transition-all duration-300 hover:border-white/60 hover:bg-white/10"
          >
            <ShoppingBag className="h-4 w-4 stroke-[1.75]" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-semibold text-black">
                {cartCount}
              </span>
            )}
          </button>

          {/* Pill-Shaped Contact Button */}
          <Link
            href="/contact"
            className="group flex items-center gap-3.5 rounded-full bg-black border border-white/25 bg-white/0.02 py-1.5 pr-6 pl-1.5 transition-all duration-300 hover:border-white/60 hover:bg-white/[0.07]"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors duration-300 group-hover:bg-white group-hover:text-black">
              <Mail className="h-4 w-4 stroke-[1.75]" />
            </span>
            <span className="text-sm font-normal tracking-wide text-white/90 group-hover:text-white">
              Contact
            </span>
          </Link>
        </div>
      </div>
    </nav>
  );
}