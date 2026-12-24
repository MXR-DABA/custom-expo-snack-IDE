// Every display choice. The first one in each list is where people start.
export const OPTIONS = {
  style: { neutral: 'Neutral', hacker: 'Hacker', cozy: 'Cozy' },
  mode: { auto: "Match computer", light: "Light", dark: "Dark" },
  color: { color: "Color", bw: "Black and white" },
  font: {
    standard: "Standard",
    atkinson: "Atkinson Hyperlegible",
    lexend: "Lexend",
    dyslexic: "OpenDyslexic",
  },
};

export const SIZES = { min: 80, max: 200, step: 10 };

const first = (choices) => Object.keys(choices)[0];
export const DEFAULTS = {
  size: 100,
  ...Object.fromEntries(
    Object.entries(OPTIONS).map(([name, choices]) => [name, first(choices)])
  ),
};

// Saved settings could be old or damaged, so keep only what still makes sense.
export function clean(saved) {
  const size = Number(saved?.size);
  const settings = {
    size: size >= SIZES.min && size <= SIZES.max ? size : DEFAULTS.size,
  };
  for (const [name, choices] of Object.entries(OPTIONS)) {
    settings[name] = Object.hasOwn(choices, saved?.[name])
      ? saved[name]
      : DEFAULTS[name];
  }
  return settings;
}
