// Small browser versions of Node's "assert" and "module", which snack-sdk imports.
export default function assert(value, message) {
  if (!value) throw new Error(message ?? "Assertion failed");
}

export const builtinModules = [];
