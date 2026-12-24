import { useEffect, useEffectEvent, useRef } from 'react'
import * as monaco from 'monaco-editor/editor/editor.api'
import 'monaco-editor/features/register.all'
import 'monaco-editor/languages/definitions/javascript/register'
import 'monaco-editor/languages/definitions/typescript/register'
import 'monaco-editor/languages/features/json/register'
import { JsxEmit, ScriptTarget, javascriptDefaults, typescriptDefaults } from 'monaco-editor/languages/features/typescript/register'
import EditorWorker from 'monaco-editor/editor/editor.worker?worker'
import JsonWorker from 'monaco-editor/languages/features/json/json.worker?worker'
import TypeScriptWorker from 'monaco-editor/languages/features/typescript/ts.worker?worker'
import { useDisplay } from '@/features/display'

// Monaco checks code in background workers. These come from our own site.
self.MonacoEnvironment = {
  getWorker(_, language) {
    if (language === 'json') return new JsonWorker()
    if (language === 'javascript' || language === 'typescript') return new TypeScriptWorker()
    return new EditorWorker()
  },
}

for (const defaults of [javascriptDefaults, typescriptDefaults]) {
  defaults.setCompilerOptions({ jsx: JsxEmit.React, target: ScriptTarget.ESNext, allowJs: true, allowNonTsExtensions: true })
  // Underline typing mistakes, but don't complain that it can't find 'react-native'.
  defaults.setDiagnosticsOptions({ noSemanticValidation: true, noSuggestionDiagnostics: true })
}

const cssValue = (name) => getComputedStyle(document.documentElement).getPropertyValue(name)

// Any CSS color, as the #rrggbb that Monaco needs.
function cssColor(name) {
  const paint = document.createElement('canvas').getContext('2d')
  paint.fillStyle = cssValue(name)
  return paint.fillStyle
}

// Gives the editor the same colors as the rest of the app. They're all in index.css.
function matchTheme({ dark, color, style }) {
  const plain = color === 'bw'
  const plainBrackets = plain || style !== 'neutral'
  const words = cssColor('--color-base-content')
  const text = (token, color, fontStyle) => ({ token, foreground: cssColor(color).slice(1), fontStyle })
  monaco.editor.defineTheme('sandbox', {
    base: dark ? 'vs-dark' : 'vs',
    inherit: true,
    rules: [
      text('', '--color-base-content'),
      text('keyword', '--code-keyword', plain ? 'bold' : ''),
      text('string', '--code-string'),
      text('number', '--code-string'),
      text('type.identifier', '--code-name'),
      text('comment', '--code-comment', 'italic'),
      text('string.key.json', '--code-name'),
      text('string.value.json', '--code-string'),
    ],
    colors: {
      'editor.background': cssColor('--color-base-100'),
      'editor.foreground': words,
      'editor.lineHighlightBorder': cssColor('--color-base-300'),
      'editor.selectionBackground': cssColor('--tint'),
      'editorCursor.foreground': cssColor('--color-primary'),
      'editorLineNumber.foreground': cssColor('--muted'),
      'editorLineNumber.activeForeground': words,
      // Monaco's own bracket colors only suit the Neutral style.
      ...(plain && { 'editorError.foreground': words, 'editorBracketMatch.border': words }),
      ...(plainBrackets && Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`editorBracketHighlight.foreground${n}`, words]))),
    },
  })
  monaco.editor.setTheme('sandbox')
}

const uriFor = (path) => monaco.Uri.parse(`file:///${path}`)

export default function Editor({ path, files, onChange, jumpTo, readOnly }) {
  const box = useRef(null)
  const editor = useRef(null)
  const display = useDisplay()
  const positions = useRef({}) // where the cursor was in each file

  const handleTyping = useEffectEvent(() => {
    if (!readOnly) onChange(path, editor.current.getValue())
  })
  // Each file gets its own Monaco "model", so each file has its own undo history.
  const getModel = useEffectEvent(
    (file) => monaco.editor.getModel(uriFor(file)) ?? monaco.editor.createModel(files[file], undefined, uriFor(file))
  )

  // Create the editor once.
  useEffect(() => {
    editor.current = monaco.editor.create(box.current, {
      model: null,
      automaticLayout: true,
      lineHeight: 1.7,
      padding: { top: 12 },
      tabSize: 2,
      wordWrap: 'on',
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      fixedOverflowWidgets: true,
    })
    editor.current.onDidChangeModelContent(() => handleTyping())
    return () => {
      editor.current.dispose()
      monaco.editor.getModels().forEach((model) => model.dispose())
    }
  }, [])

  // Follow the display settings.
  useEffect(() => {
    const fontFamily = cssValue('--code-font')
    const letter = parseFloat(getComputedStyle(document.documentElement).fontSize)
    matchTheme(display)
    editor.current.updateOptions({ fontFamily, fontSize: letter * 0.94 })
    // Measure the letters again once the font arrives, so the cursor lines up.
    document.fonts.load(`16px ${fontFamily}`).then(() => monaco.editor.remeasureFonts())
  }, [display])

  // Show the open file, and remember the cursor when leaving it.
  useEffect(() => {
    const current = editor.current
    const saved = positions.current
    current.setModel(getModel(path))
    if (saved[path]) current.restoreViewState(saved[path])
    return () => {
      saved[path] = current.saveViewState()
    }
  }, [path])


  useEffect(() => {
    editor.current.updateOptions({ readOnly })
  }, [readOnly])

  // package.json can change while it's open, when a package is added or removed.
  useEffect(() => {
    const model = editor.current.getModel()
    if (readOnly && model.getValue() !== files[path]) model.setValue(files[path])
  }, [readOnly, files, path])
    // Move to a line when a student clicks an error.
    useEffect(() => {
        if (!jumpTo) return
        const position = { lineNumber: jumpTo.line, column: jumpTo.column ?? 1 }
        editor.current.setPosition(position)
        editor.current.revealPositionInCenter(position)
        editor.current.focus()
        }, [jumpTo])
        
  // Forget files that were deleted or renamed.
  useEffect(() => {
    for (const model of monaco.editor.getModels()) {
      if (!(model.uri.path.slice(1) in files)) model.dispose()
    }
  }, [files])

  return <div ref={box} className="min-h-0 flex-1" />
}