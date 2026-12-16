"use client";

import { useEffect, useState } from "react";

export const DEFAULT_HERO_SLIDES = [
  "/images/hero/hero-1.jpg",
  "/images/hero/hero-2.jpg",
  "/images/hero/hero-3.jpg",
] as const;

type HeroCarouselProps = {
  slides?: readonly string[];
  alt: string;
};

export function HeroCarousel({ slides = DEFAULT_HERO_SLIDES, alt }: HeroCarouselProps) {
  const list = slides.length > 0 ? slides : DEFAULT_HERO_SLIDES;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const activeIndex = list.length > 0 ? index % list.length : 0;

  useEffect(() => {
    if (paused || list.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % list.length);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [paused, list.length]);

  function pause() {
    setPaused(true);
  }

  function resume() {
    setPaused(false);
  }

  return (
    <div
      className="relative h-64 w-full overflow-hidden rounded-photo sm:h-72"
      onMouseEnter={pause}
      onMouseLeave={resume}
      onTouchStart={pause}
      onTouchEnd={resume}
      onTouchCancel={resume}
    >
      {list.map((src, slideIndex) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          src={src}
          alt={slideIndex === activeIndex ? alt : ""}
          aria-hidden={slideIndex !== activeIndex}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
            slideIndex === activeIndex ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
      <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
        {list.map((src, dotIndex) => (
          <button
            key={src}
            type="button"
            aria-label={`顯示第 ${dotIndex + 1} 張主視覺`}
            aria-current={dotIndex === activeIndex}
            onClick={() => setIndex(dotIndex)}
            className={`h-2 w-2 rounded-full transition ${
              dotIndex === activeIndex ? "bg-white shadow-sm" : "bg-white/50 hover:bg-white/80"
            }`}
          />
        ))}
      </div>
    </div>
  );
}