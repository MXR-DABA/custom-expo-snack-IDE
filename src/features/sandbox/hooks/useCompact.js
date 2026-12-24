import { useEffect, useState } from "react";
import { useDisplay } from "@/features/display";

const ROOM_NEEDED = 64; // how many letters wide the page must be to fit three columns

// True when the window is too small for three columns, or the text is too big.
export function useCompact() {
  const { size, font } = useDisplay();
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    function measure() {
      const wide = font === "dyslexic" ? 1.2 : 1; // OpenDyslexic takes more space
      const letter =
        parseFloat(getComputedStyle(document.documentElement).fontSize) * wide;
      setCompact(window.innerWidth / letter < ROOM_NEEDED);
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [size, font]);

  return compact;
}
