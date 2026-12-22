import { useEffect, useRef, useState } from "react";
import { Snack } from "snack-sdk";

// Expo Go only opens the newest SDK, so this changes when Expo releases a new one.
const SDK_VERSION = "58.0.0";

// Our own copy of Expo's preview, from public/player.
const PLAYER_URL = `${window.location.origin}/player/%%SDK_VERSION%%`;

const MAX_LOGS = 200;

const toSnackFile = (code) => ({ type: "CODE", contents: code });

// The page has one phone, so it gets exactly one Snack. A second one would keep its own
// copy of the files and could send old code to the phone.
const previewRef = { current: null }; // the phone's iframe window
let snack;
let nextLogId = 1;

function getSnack(files) {
  snack ??= new Snack({
    name: "React Native Sandbox",
    sdkVersion: SDK_VERSION,
    files: Object.fromEntries(
      Object.entries(files).map(([path, code]) => [path, toSnackFile(code)])
    ),
    codeChangesDelay: 700, // wait for a pause in typing before running
    webPreviewRef: previewRef,
    webPlayerURL: PLAYER_URL,
  });
  return snack;
}

export function useSnack(files) {
  const snack = getSnack(files);
  const sentFiles = useRef(files);
  const [state, setState] = useState(() => snack.getState());
  const [logs, setLogs] = useState([]);

  useEffect(
    () => snack.addStateListener((newState) => setState(newState)),
    [snack]
  );

  // Collect everything the app prints with console.log, console.warn and console.error.
  useEffect(
    () =>
      snack.addLogListener(({ type, message, connectedClient }) => {
        const phone =
          connectedClient?.transport === "webplayer"
            ? null
            : connectedClient?.name;
        setLogs((old) =>
          [...old, { id: nextLogId++, type, message, phone }].slice(-MAX_LOGS)
        );
      }),
    [snack]
  );

  // Send only the files that changed. null means the file was deleted.
  useEffect(() => {
    const before = sentFiles.current;
    const changes = {};
    for (const path in files)
      if (files[path] !== before[path])
        changes[path] = toSnackFile(files[path]);
    for (const path in before) if (!(path in files)) changes[path] = null;
    sentFiles.current = files;
    if (Object.keys(changes).length > 0) snack.updateFiles(changes);
  }, [snack, files]);

  const devices = Object.values(state.connectedClients);

  return {
    previewRef,
    previewURL: state.webPreviewURL,
    previewReady: devices.some((device) => device.transport === "webplayer"),
    restart: () => {
      setLogs([]);
      snack.reloadConnectedClients();
    },
    phones: devices.filter((device) => device.transport !== "webplayer"),
    phoneURL: state.online ? state.url : null, // what the QR code opens
    goOnline: () => snack.setOnline(true),
    logs,
    clearLogs: () => setLogs([]),
    error: devices.find((device) => device.error)?.error ?? null,
  };
}

// While developing, reload the page when this file changes, so there's still only one Snack.
import.meta.hot?.accept(() => window.location.reload());
