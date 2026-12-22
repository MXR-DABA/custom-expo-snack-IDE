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

const uriFor = (path) => monaco.Uri.parse(`file:///${path}`)

export default function Editor({ path, files, onChange, jumpTo, readOnly }) {
  const box = useRef(null)
  const editor = useRef(null)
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
      fontSize: 15,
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