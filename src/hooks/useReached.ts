import { useEffect, useState } from "react";

/**
 * Returns whether the element with the given id has reached the middle of the
 * viewport, or the page is scrolled to the bottom.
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
