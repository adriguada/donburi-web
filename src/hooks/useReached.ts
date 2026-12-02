import { useEffect, useState } from "react";

/**
 * True once the element with the given id has been scrolled up to the middle
 * of the screen (or the page cannot be scrolled any further down).
 */
export function useReached(id: string): boolean {
  const [reached, setReached] = useState(false);

  useEffect(() => {
    const update = () => {
      const element = document.getElementById(id);
      if (!element) return;
      const atBottom =
        window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      setReached(element.getBoundingClientRect().top < window.innerHeight / 2 || atBottom);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [id]);

  return reached;
}
