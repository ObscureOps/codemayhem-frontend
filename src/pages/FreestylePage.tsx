import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EditorState } from '@codemirror/state'
import { EditorView, keymap, lineNumbers } from '@codemirror/view'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { bracketMatching, indentOnInput, syntaxHighlighting } from '@codemirror/language'
import { cpp } from '@codemirror/lang-cpp'
import { java } from '@codemirror/lang-java'
import { sql } from '@codemirror/lang-sql'
import {
  ArrowLeft, CircleAlert, CircleCheck, FileCode2, Play,
  RefreshCw, Square, Terminal, X,
} from 'lucide-react'
import { freestyleClient, validateWorkspaceFiles } from '../api/freestyleClient'
import type { FreestyleLanguage, FreestyleResponse } from '../api/types/freestyle'
import { FreestyleWorkspace } from '../features/freestyle/FreestyleWorkspace'
import { buildEditorHighlightStyle, buildEditorTheme } from '../features/problems/editorTheme'

type Discovery =
  | { phase: 'loading' }
  | { phase: 'ready'; languages: FreestyleLanguage[]; info: Record<string, { toolchain: Record<string, string>; allowedFiles: string[] }> }
  | { phase: 'error'; message: string }

type ExecutionPhase =
  | 'idle'
  | 'connecting'
  | 'completed'
  | 'error'
  | 'cancelled'

type FileEntry = { name: string; content: string }

type WorkspaceState = {
  files: FileEntry[]
  activeFile: string
  discovery: Discovery
  phase: ExecutionPhase
  language: string
  output: string
  error: string
  result: FreestyleResponse | null
  stdin: string
}

type Action =
  | { type: 'discovery-ready'; languages: string[]; info: Record<string, { toolchain: Record<string, string>; allowedFiles: string[] }> }
  | { type: 'discovery-error'; message: string }
  | { type: 'language'; value: string }
  | { type: 'file-content'; name: string; content: string }
  | { type: 'file-add'; file: FileEntry }
  | { type: 'file-rename'; oldName: string; newName: string }
  | { type: 'file-delete'; name: string }
  | { type: 'files-import'; files: FileEntry[] }
  | { type: 'file-select'; name: string }
  | { type: 'stdin-input'; value: string }
  | { type: 'phase'; value: ExecutionPhase }
  | { type: 'error'; value: string }
  | { type: 'result'; value: FreestyleResponse }
  | { type: 'clear' }

const C_STARTER = `#include <stdio.h>\n\nint main(void) {\n    printf("Hello, CodeMayhem!\\n");\n    return 0;\n}\n`
const BASH_STARTER = `#!/usr/bin/env bash\necho "Hello, CodeMayhem!"\n`

function starterFor(language: string): FileEntry {
  return language.toLowerCase().includes('bash')
    ? { name: 'main.sh', content: BASH_STARTER }
    : { name: 'src/main.c', content: C_STARTER }
}
const initial: WorkspaceState = {
  files: [{ name: 'src/main.c', content: C_STARTER }],
  activeFile: 'src/main.c',
  discovery: { phase: 'loading' },
  phase: 'idle',
  language: '',
  output: '',
  error: '',
  result: null,
  stdin: '',
}

function reducer(state: WorkspaceState, action: Action): WorkspaceState {
  switch (action.type) {
    case 'discovery-ready':
      return {
        ...state,
        language: action.languages.includes(state.language)
          ? state.language
          : action.languages[0] ?? '',
        files: state.files.length === 1 && state.files[0]?.name === 'src/main.c' && state.files[0]?.content === C_STARTER
          ? [starterFor(action.languages.includes(state.language) ? state.language : action.languages[0] ?? '')]
          : state.files,
        activeFile: state.files.length === 1 && state.files[0]?.name === 'src/main.c' && state.files[0]?.content === C_STARTER
          ? starterFor(action.languages.includes(state.language) ? state.language : action.languages[0] ?? '').name
          : state.activeFile,
        discovery: {
          phase: 'ready',
          languages: action.languages,
          info: action.info,
        },
      }

    case 'discovery-error':
      return {
        ...state,
        discovery: { phase: 'error', message: action.message },
      }

    case 'language':
      return {
        ...state,
        language: action.value,
        files: [starterFor(action.value)],
        activeFile: starterFor(action.value).name,
        phase: 'idle',
        output: '',
        error: '',
        result: null,
      }

    case 'file-content':
      return {
        ...state,
        files: state.files.map((file) =>
          file.name === action.name
            ? { ...file, content: action.content }
            : file,
        ),
      }

    case 'file-add':
      return {
        ...state,
        files: [...state.files, action.file],
        activeFile: action.file.name,
      }

    case 'file-rename': {
      const files = state.files.map((file) =>
        file.name === action.oldName ? { ...file, name: action.newName } : file,
      )
      return {
        ...state,
        files,
        activeFile: state.activeFile === action.oldName ? action.newName : state.activeFile,
      }
    }

    case 'file-delete': {
      const files = state.files.filter((file) => file.name !== action.name)
      return {
        ...state,
        files: files.length ? files : [starterFor(state.language)],
        activeFile: state.activeFile === action.name
          ? (files[0]?.name ?? starterFor(state.language).name)
          : state.activeFile,
      }
    }

    case 'files-import': {
      const merged = new Map(state.files.map((file) => [file.name, file]))
      for (const file of action.files) merged.set(file.name, file)
      const files = [...merged.values()]
      return { ...state, files, activeFile: action.files[0]?.name ?? state.activeFile }
    }

    case 'file-select':
      return { ...state, activeFile: action.name }

    case 'stdin-input':
      return { ...state, stdin: action.value }

    case 'phase':
      return { ...state, phase: action.value }

    case 'error':
      return { ...state, phase: 'error', error: action.value }

    case 'result':
      return {
        ...state,
        phase: 'completed',
        result: action.value,
        output: action.value.output,
      }

    case 'clear':
      return {
        ...state,
        phase: 'idle',
        output: '',
        error: '',
        result: null,
      }

    default:
      return state
  }
}

const button =
  'inline-flex items-center justify-center gap-2 border px-3 py-2 font-mono text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb100] disabled:cursor-not-allowed disabled:opacity-40'

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

function filenameValidationMessage(invalidFiles: string[], allowedPatterns: string[]): string {
  return [
    'The compiler rejected these workspace filenames.',
    `Allowed patterns: ${allowedPatterns.join(', ') || 'none reported'}`,
    'Unsupported files:',
    ...invalidFiles.map((name) => `• ${name}`),
  ].join('\n')
}

export default function FreestylePage() {
  const navigate = useNavigate()
  const [state, dispatch] = useReducer(reducer, initial)
  const [editorReady, setEditorReady] = useState(false)

  const editorHost = useRef<HTMLDivElement | null>(null)
  const editorView = useRef<EditorView | null>(null)
  const batchAbort = useRef<AbortController | null>(null)

  const activeFile = useMemo(
    () =>
      state.files.find((file) => file.name === state.activeFile) ??
      state.files[0],
    [state.files, state.activeFile],
  )

  const isBusy = state.phase === 'connecting'

  const filesObject = useCallback(
    () =>
      Object.fromEntries(
        state.files.map((file) => [file.name, file.content]),
      ),
    [state.files],
  )

  useEffect(() => {
    const controller = new AbortController()

    freestyleClient
      .discover(controller.signal)
      .then((data) => {
        dispatch({
          type: 'discovery-ready',
          languages: Object.keys(data.info).sort(),
          info: data.info,
        })
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          dispatch({
            type: 'discovery-error',
            message:
              error instanceof Error
                ? error.message
                : 'Unable to load compilers.',
          })
        }
      })

    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!editorHost.current || !activeFile) return

    const languageId = state.language.toLowerCase()

    const languageExtension =
      /(^|[^a-z])c([^a-z]|$)|gcc/.test(languageId)
        ? cpp()
        : languageId.includes('java')
          ? java()
          : languageId.includes('sql')
            ? sql()
            : []

    const view = new EditorView({
      state: EditorState.create({
        doc: activeFile.content,
        extensions: [
          lineNumbers(),
          history(),
          bracketMatching(),
          indentOnInput(),
          keymap.of([...defaultKeymap, ...historyKeymap]),
          ...(Array.isArray(languageExtension)
            ? languageExtension
            : [languageExtension]),
          buildEditorTheme('ink', 14),
          syntaxHighlighting(buildEditorHighlightStyle('ink')),
          EditorView.lineWrapping,
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              dispatch({
                type: 'file-content',
                name: activeFile.name,
                content: update.state.doc.toString(),
              })
            }
          }),
        ],
      }),
      parent: editorHost.current,
    })

    editorView.current = view
    setEditorReady(true)

    return () => {
      view.destroy()
      editorView.current = null
      setEditorReady(false)
    }
    // The selected file name and language define the editor instance; content sync is handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFile?.name, state.language])

  // Keep external file updates reflected in the editor without losing undo history.
  useEffect(() => {
    const view = editorView.current
    if (!view || !activeFile) return

    const current = view.state.doc.toString()

    if (current !== activeFile.content) {
      view.dispatch({
        changes: {
          from: 0,
          to: current.length,
          insert: activeFile.content,
        },
      })
    }
    // Content updates are synchronized into the existing editor to preserve undo history.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFile?.content, activeFile?.name])

  useEffect(
    () => () => {
      batchAbort.current?.abort()
      batchAbort.current = null
    },
    [],
  )

  function validateBeforeExecution(): boolean {
    if (!state.language) {
      dispatch({ type: 'error', value: 'Select a compiler before running code.' })
      return false
    }

    const allowedPatterns =
      state.discovery.phase === 'ready'
        ? state.discovery.info[state.language]?.allowedFiles ?? []
        : []
    const invalidFiles = validateWorkspaceFiles(filesObject(), allowedPatterns)

    if (invalidFiles.length > 0) {
      dispatch({
        type: 'error',
        value: filenameValidationMessage(invalidFiles, allowedPatterns),
      })
      return false
    }

    const requestBytes = new TextEncoder().encode(JSON.stringify({
      files: filesObject(),
      input: state.stdin,
    })).byteLength
    if (requestBytes > 12 * 1024) {
      dispatch({
        type: 'error',
        value: 'This workspace and stdin exceed the 12 KB safe compiler request budget. Reduce the files or input before running.',
      })
      return false
    }

    return true
  }

  async function runExecution() {
    if (!state.language || isBusy) return
    if (!validateBeforeExecution()) return

    dispatch({ type: 'clear' })
    dispatch({ type: 'phase', value: 'connecting' })

    const controller = new AbortController()
    batchAbort.current = controller

    try {
      const result = await freestyleClient.run(
        state.language,
        {
          files: filesObject(),
          input: state.stdin,
        },
        controller.signal,
      )

      dispatch({ type: 'result', value: result })
    } catch (error) {
      if (controller.signal.aborted || isAbortError(error)) {
        dispatch({ type: 'phase', value: 'cancelled' })
      } else {
        dispatch({
          type: 'error',
          value:
            error instanceof Error
              ? error.message
              : 'Execution failed.',
        })
      }
    } finally {
      if (batchAbort.current === controller) {
        batchAbort.current = null
      }
    }
  }

  function cancelExecution() {
    batchAbort.current?.abort()
    batchAbort.current = null

    dispatch({ type: 'phase', value: 'cancelled' })
  }

  function clearExecution() {
    batchAbort.current?.abort()
    batchAbort.current = null

    dispatch({ type: 'clear' })
  }


  const unavailable =
    state.discovery.phase !== 'ready' || !state.language

  const result = state.result

  return (
    <main className="cyber-workbench flex min-h-screen flex-col bg-[#080c12] text-[#e8e5dc]">
      <header className="cyber-header-trace flex min-h-16 items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="cyber-terminal-mark shrink-0">
            <Terminal size={18} />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[10px] tracking-[0.14em] text-[#ffb100]">
              CODE MAYHEM / PUBLIC WORKSPACE
            </p>
            <h1 className="truncate text-lg font-semibold">Freestyle</h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/login')}
          className={`${button} shrink-0 border-white/20 text-white/65 hover:border-[#ffb100] hover:text-[#ffb100]`}
        >
          <ArrowLeft size={14} />
          <span className="hidden sm:inline">RETURN TO LOGIN</span>
          <span className="sm:hidden">EXIT</span>
        </button>
      </header>

      <section className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0b1119] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 font-mono text-xs text-white/55">
          <span className="h-2 w-2 rounded-full bg-[#ffb100]" />
          WORKSPACE
          <span className="text-white/20">/</span>
          <span className="text-white/80">
            {activeFile?.name ?? 'No file'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="freestyle-language"
            className="font-mono text-[10px] text-white/45"
          >
            COMPILER
          </label>

          <select
            id="freestyle-language"
            value={state.language}
            disabled={state.discovery.phase !== 'ready' || isBusy}
            onChange={(event) =>
              dispatch({ type: 'language', value: event.target.value })
            }
            className="border border-white/15 bg-[#080c12] px-3 py-2 font-mono text-xs text-white disabled:opacity-50"
          >
            {state.discovery.phase === 'ready' &&
              state.discovery.languages.map((language) => (
                <option key={language} value={language}>
                  {language}
                </option>
              ))}

            {state.discovery.phase !== 'ready' && (
              <option value="">Loading…</option>
            )}
          </select>

          {isBusy ? (
            <button
              type="button"
              onClick={cancelExecution}
              className={`${button} border-[#e58b80]/60 text-[#e58b80]`}
            >
              <Square size={13} />
              CANCEL RUN
            </button>
          ) : (
            <button
              type="button"
              onClick={runExecution}
              disabled={unavailable}
              className={`${button} border-[#ffb100] bg-[#ffb100] font-semibold text-[#101216] hover:bg-[#ffc13a]`}
            >
              <Play size={14} />
              RUN CODE
            </button>
          )}
        </div>
      </section>

      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)]">
        <FreestyleWorkspace
          files={state.files}
          activeFile={state.activeFile}
          onSelect={(name) => dispatch({ type: 'file-select', name })}
          onAdd={(file) => dispatch({ type: 'file-add', file })}
          onImport={(files) => dispatch({ type: 'files-import', files })}
          onRename={(oldName, newName) => dispatch({ type: 'file-rename', oldName, newName })}
          onDelete={(name) => dispatch({ type: 'file-delete', name })}
        />

        <section className="flex min-w-0 flex-col">
          <div className="flex min-h-10 items-center justify-between border-b border-white/10 bg-[#0d131c] px-4">
            <div className="flex items-center gap-2 text-xs text-white/75">
              <FileCode2 size={13} className="text-[#ffb100]" />
              {activeFile?.name}
            </div>

            <span className="font-mono text-[10px] text-white/30">
              {editorReady ? 'EDITOR READY' : 'INITIALIZING EDITOR'}
            </span>
          </div>

          <div className="min-h-[360px] flex-1 bg-[#15181f]">
            <div
              ref={editorHost}
              className="h-full min-h-[360px] text-sm"
            />
          </div>

          <section className="border-t border-white/10 bg-[#0b1119]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2">
                <Terminal size={14} className="text-[#ffb100]" />
                <h2 className="font-mono text-[10px] tracking-wider text-white/65">
                  STANDARD INPUT / OUTPUT
                </h2>
              </div>
              <span className="font-mono text-[10px] text-white/35">
                INPUT IS SENT BEFORE EXECUTION
              </span>
            </div>

            <div className="max-h-52 min-h-20 overflow-y-auto border-b border-white/10 px-4 py-3 font-mono text-xs leading-5 text-white/75">
              <pre className="whitespace-pre-wrap break-words">
                {state.output || 'Program output will appear here after execution.'}
              </pre>
              {state.error && (
                <p className="mt-2 whitespace-pre-wrap text-[#e58b80]">
                  {state.error}
                </p>
              )}
            </div>

            <div className="border-t border-white/10 p-3">
              <label
                htmlFor="freestyle-stdin"
                className="mb-2 block font-mono text-[10px] tracking-wider text-white/40"
              >
                PROGRAM STDIN
              </label>
              <textarea
                id="freestyle-stdin"
                aria-label="Program standard input"
                value={state.stdin}
                onChange={(event) =>
                  dispatch({ type: 'stdin-input', value: event.target.value })
                }
                disabled={isBusy}
                rows={3}
                spellCheck={false}
                placeholder="Enter input exactly as the program should read it. End-of-file is delivered automatically after this input is consumed."
                className="block w-full resize-y border border-white/15 bg-[#080c12] px-3 py-2 font-mono text-xs leading-5 text-white outline-none placeholder:text-white/25 focus:border-[#ffb100] disabled:opacity-40"
              />
            </div>
          </section>

          <section className="border-t border-white/10 bg-[#080c12]">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2">
                <Terminal size={14} className="text-[#ffb100]" />
                <h2 className="font-mono text-[10px] tracking-wider text-white/65">
                  EXECUTION
                </h2>
              </div>

              <button
                type="button"
                onClick={clearExecution}
                disabled={
                  state.phase === 'idle' &&
                  !state.output &&
                  !state.error
                }
                className="inline-flex items-center gap-1 text-[10px] text-white/35 hover:text-white/75 disabled:opacity-30"
              >
                <X size={12} />
                CLEAR
              </button>
            </div>

            <div className="min-h-20 px-4 py-3 font-mono text-xs leading-6">
              {state.phase === 'idle' && (
                <p className="text-white/30">
                  Run your program to see its execution status.
                </p>
              )}

              {state.phase === 'connecting' && (
                <p className="flex items-center gap-2 text-[#ffb100]">
                  <RefreshCw size={13} className="animate-spin" />
                  Connecting to compiler…
                </p>
              )}

              {isBusy && state.phase !== 'connecting' && (
                <p className="text-[#ffb100]">
                  Program is running with the supplied standard input.
                </p>
              )}

              {state.phase === 'cancelled' && (
                <p className="text-white/50">
                  Execution cancelled. The compiler request was aborted.
                </p>
              )}

              {state.phase === 'error' && (
                <p className="flex items-start gap-2 whitespace-pre-wrap text-[#e58b80]">
                  <CircleAlert size={14} className="mt-1 shrink-0" />
                  {state.error}
                </p>
              )}

              {result && (
                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/10 pb-2 text-[10px]">
                    <span className="flex items-center gap-1.5 text-[#8acb9a]">
                      <CircleCheck size={12} />
                      EXECUTION FINISHED
                    </span>

                    <span className="text-white/40">
                      {result.name}
                    </span>

                    <span
                      className={
                        result.status === 0
                          ? 'text-[#8acb9a]'
                          : 'text-[#e58b80]'
                      }
                    >
                      EXIT {result.status}
                    </span>
                  </div>

                  {Object.entries(result.toolchain ?? {}).map(
                    ([name, version]) => (
                      <p
                        key={name}
                        className="text-[10px] leading-5 text-white/45"
                      >
                        {name}: {version}
                      </p>
                    ),
                  )}
                </div>
              )}
            </div>
          </section>
        </section>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0b1119] px-4 py-2.5 text-[10px] text-white/30 sm:px-6">
        <span>CODEMAYHEM // FREESTYLE WORKSPACE</span>
        <span>Batch execution with buffered stdin · No account required</span>
      </footer>
    </main>
  )
}
