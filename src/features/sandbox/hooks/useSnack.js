import { PLAYER_ORIGIN } from '@/config/env'
import { useEffect, useMemo, useRef, useState } from "react";
import { Snack, getPreloadedModules } from "snack-sdk";

// Expo Go only opens the newest SDK, so this changes when Expo releases a new one.
export const SDK_VERSION = "58.0.0";

// Our own copy of Expo's preview, from public/player.
const PLAYER_URL = `${PLAYER_ORIGIN}/player/%%SDK_VERSION%%`;

const MAX_LOGS = 200;

// Every Expo project starts with these.
const {
  expo,
  react,
  "react-native": reactNative,
} = getPreloadedModules(SDK_VERSION, true);
const STARTING_PACKAGES = { expo, react, "react-native": reactNative };

const toSnackFile = (code) => ({ type: "CODE", contents: code });
const toSnackPackage = (version) => ({ version });
const convertAll = (items, convert) =>
  Object.fromEntries(
    Object.entries(items).map(([key, value]) => [key, convert(value)])
  );

// What changed between two objects, in the form Snack expects. null means it was removed.
function findChanges(before, after, convert) {
  const changes = {};
  for (const key in after)
    if (after[key] !== before[key]) changes[key] = convert(after[key]);
  for (const key in before) if (!(key in after)) changes[key] = null;
  return Object.keys(changes).length > 0 ? changes : null;
}

// The page has one phone, so it gets exactly one Snack. A second one would keep its own
// copy of the files and could send old code to the phone.
const previewRef = { current: null }; // the phone's iframe window
let snack;
let nextLogId = 1;

function getSnack(files, packages) {
  snack ??= new Snack({
    name: "React Native Sandbox",
    sdkVersion: SDK_VERSION,
    files: convertAll(files, toSnackFile),
    dependencies: convertAll(packages, toSnackPackage),
    codeChangesDelay: 700, // wait for a pause in typing before running
    webPreviewRef: previewRef,
    webPlayerURL: PLAYER_URL,
  });
  return snack;
}

export function useSnack(files, packages) {
  const snack = getSnack(files, packages);
  const sentFiles = useRef(files);
  const sentPackages = useRef(packages);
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
        // The preview prints this when it can't cache a package. Nothing is wrong for the student.
        if (message.includes("IDBObjectStore")) return;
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

  // Send only what changed.
  useEffect(() => {
    const changes = findChanges(sentFiles.current, files, toSnackFile);
    sentFiles.current = files;
    if (changes) snack.updateFiles(changes);
  }, [snack, files]);

  useEffect(() => {
    const changes = findChanges(sentPackages.current, packages, toSnackPackage);
    sentPackages.current = packages;
    if (changes) snack.updateDependencies(changes);
  }, [snack, packages]);

  const devices = Object.values(state.connectedClients);

  // Packages that are ready, with exact versions: { react: '19.3.0', dayjs: '1.11.23' }
  const { dependencies } = state;
  const installed = useMemo(() => {
    const ready = Object.entries(dependencies).filter(
      ([, { handle }]) => handle
    );
    return {
      ...STARTING_PACKAGES,
      ...Object.fromEntries(
        ready.map(([name, { handle }]) => [name, handle.split("@").pop()])
      ),
    };
  }, [dependencies]);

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
    installed,
    packageStatus: state.dependencies, // { dayjs: { version, handle, error } }
    neededPackages: state.missingDependencies, // packages that other packages rely on
    bestVersions: state.wantedDependencyVersions, // the versions that fit this Expo SDK
    error: devices.find((device) => device.error)?.error ?? null,
  };
}

// While developing, reload the page when this file changes, so there's still only one Snack.
import.meta.hot?.accept(() => window.location.reload());
