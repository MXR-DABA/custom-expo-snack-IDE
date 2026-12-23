import { useEffect, useState } from "react";

// Like useState, but remembers the value in this browser.
export function useSaved(key, start) {
  const [value, setValue] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? start;
    } catch {
      return start;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // This browser is blocking storage, so the setting lasts until the page closes.
    }
  }, [key, value]);

  return [value, setValue];
}
