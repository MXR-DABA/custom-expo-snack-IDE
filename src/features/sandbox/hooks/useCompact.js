import { useEffect, useState } from "react";
import { useDisplay } from "@/features/display";

const ROOM_NEEDED = 64 // how many letters wide the page must be to fit three columns

// Some fonts take more space than others.
function widthOf({ font, style }) {
  if (font === 'dyslexic') return 1.2
  return font === 'standard' && style === 'hacker' ? 1.15 : 1
}

// True when the window is too small for three columns, or the text is too big.
export function useCompact() {
  const display = useDisplay();
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    function measure() {
      const letter = parseFloat(getComputedStyle(document.documentElement).fontSize) * widthOf(display);
      setCompact(window.innerWidth / letter < ROOM_NEEDED);
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [display]);

  return compact;
}
