import { STORAGE_KEY } from "@/config/env";

// App.js is where every project starts, so it can't be renamed or deleted.
export const ENTRY = "App.js";

export const STARTER_FILES = {
  "App.js": `import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Counter from './components/Counter';

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Hello, React Native!</Text>
      <Counter />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
});
`,
  "components/Counter.js": `import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';

export default function Counter() {
  const [count, setCount] = useState(0);

  return (
    <TouchableOpacity style={styles.button} onPress={() => setCount(count + 1)}>
      <Text style={styles.label}>Pressed {count} times</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    padding: 16,
    borderRadius: 8,
    backgroundColor: '#1c3fa8',
  },
  label: {
    fontSize: 18,
    color: '#ffffff',
  },
});
`,
};

export const STARTER_FOLDERS = ["components"];

// Returns a message for the student, or null if the name is fine.
// "siblings" are the names already used in the same place.
export function checkName(name, kind, siblings) {
  if (kind === "folder" && !/^[\w-]+$/.test(name))
    return "Use letters, numbers, - and _ only.";
  if (kind === "file" && !/^[\w.-]+\.(js|jsx|ts|tsx|json)$/.test(name))
    return "Use a name like Button.js, with no spaces.";
  if (siblings.some((other) => other.toLowerCase() === name.toLowerCase()))
    return "That name is already used here.";
  return null;
}

// What a new project looks like.
export const STARTER = {
  title: "My app",
  files: STARTER_FILES,
  folders: STARTER_FOLDERS,
  packages: {},
};

// People who aren't signed in get one project, saved in this browser.
export function loadProject() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved?.files?.[ENTRY] !== undefined && Array.isArray(saved.folders))
      return { ...STARTER, packages: {}, ...saved };
  } catch {
    // Nothing usable is saved, so use the starter project.
  }
  return STARTER;
}

export function saveProject(project) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
  } catch {
    // This browser is blocking storage. The app still works until it's closed.
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing was saved.
  }
}

// True if this browser has a project with changes in it.
export const hasDraft = () =>
  JSON.stringify(loadProject().files) !== JSON.stringify(STARTER_FILES);

// npm names can only use lowercase letters, numbers and dashes, so "Ada's Cool App" becomes "adas-cool-app".
function toPackageName(title) {
  const name = title
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return name || "my-app";
}

// The files a real Expo project has besides the student's own. We build them from what's
// installed, so students can see them. They can't be edited.
export function makeProjectFiles(files, installed, title) {
  const packageJson = {
    name: toPackageName(title),
    version: "1.0.0",
    main: "index.js",
    scripts: {
      start: "expo start",
      android: "expo start --android",
      ios: "expo start --ios",
      web: "expo start --web",
    },
    dependencies: Object.fromEntries(Object.entries(installed).sort()),
  };
  const projectFiles = {
    "index.js": `import { registerRootComponent } from 'expo';
  
  import App from './App';
  
  // This is where the app starts. It tells the phone to show App.
  registerRootComponent(App);
  `,
    "package.json": JSON.stringify(packageJson, null, 2) + "\n",
  };
  // If the student made their own index.js, show theirs instead.
  return Object.fromEntries(
    Object.entries(projectFiles).filter(([path]) => !(path in files))
  );
}
