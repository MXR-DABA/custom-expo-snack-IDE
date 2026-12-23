import { useEffect, useState } from "react";
import { saveProjectOnline } from '../api/projects'

const TOO_BIG = "23514"; // the database's code for breaking a size rule

// Saves the project online a second after the typing stops.
// Returns 'saved', 'saving', 'failed', 'too-big', 'conflict' or 'gone'.
export function useAutosave(project, title, content, hurry) {
  const active = Boolean(project?.isOwner);
  const text = JSON.stringify([title, content]);
  const [server, setServer] = useState({ text, version: project?.version }); // what's saved online
  const [problem, setProblem] = useState(null); // { kind, text }
  const [busy, setBusy] = useState(false);

  const waiting = active && text !== server.text;
  const stopped =
    ["conflict", "gone"].includes(problem?.kind) ||
    (problem?.kind === "too-big" && problem.text === text);

  useEffect(() => {
    if (!waiting || busy || stopped) return;
    async function save() {
      setBusy(true);
      try {
        const version = await saveProjectOnline(
          project.id,
          server.version,
          ...JSON.parse(text)
        );
        setServer({ text, version });
        setProblem(null);
      } catch (error) {
        const kind =
          error.code === TOO_BIG
            ? "too-big"
            : ["conflict", "gone"].includes(error.message)
            ? error.message
            : "failed";
        setProblem({ kind, text });
      }
      setBusy(false);
    }
    const timer = setTimeout(save, hurry ? 0 : problem ? 4000 : 1000);
    return () => clearTimeout(timer);
  }, [waiting, busy, stopped, project, server, text, problem, hurry]);

  // Ask before closing the page while something isn't saved yet.
  useEffect(() => {
    if (!waiting) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [waiting]);

  return waiting ? problem?.kind ?? "saving" : "saved";
}
