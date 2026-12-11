import { useRef, useState } from 'react'
import { Download, FileCode2, FileInput, FilePlus2, FolderOpen, Pencil, Trash2 } from 'lucide-react'

type WorkspaceFile = { name: string; content: string }

// Compiler requests are capped at 16 KiB including JSON overhead. Keep the
// workspace payload below that limit so imported files fail in the UI, not at
// the compiler gateway.
const MAX_WORKSPACE_BYTES = 12 * 1024

type Props = {
  files: WorkspaceFile[]
  activeFile: string
  onSelect: (name: string) => void
  onAdd: (file: WorkspaceFile) => void
  onImport: (files: WorkspaceFile[]) => void
  onRename: (oldName: string, newName: string) => void
  onDelete: (name: string) => void
}

function normalizePath(value: string): string {
  return value.replaceAll('\\', '/').replace(/^\/+/, '').replace(/\/+/g, '/')
}

function validPath(value: string): boolean {
  const parts = value.split('/')
  return Boolean(value) && !value.startsWith('/') && !parts.some((part) => !part || part === '.' || part === '..') && /^[\w./-]+$/.test(value) && /\.[a-zA-Z0-9]+$/.test(value)
}

async function readFiles(fileList: FileList | File[]): Promise<WorkspaceFile[]> {
  const accepted = Array.from(fileList).filter((file) => file.size <= MAX_WORKSPACE_BYTES)
  return Promise.all(accepted.map(async (file) => {
    const relative = 'webkitRelativePath' in file && file.webkitRelativePath
      ? file.webkitRelativePath
      : file.name
    return { name: normalizePath(relative), content: await file.text() }
  }))
}

function downloadFile(file: WorkspaceFile) {
  const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = file.name.split('/').pop() || 'source.txt'
  anchor.click()
  URL.revokeObjectURL(url)
}

export function FreestyleWorkspace({ files, activeFile, onSelect, onAdd, onImport, onRename, onDelete }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const folderInput = useRef<HTMLInputElement>(null)
  const [newName, setNewName] = useState('')
  const [renameTarget, setRenameTarget] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [message, setMessage] = useState('')
  const [dragging, setDragging] = useState(false)

  function importEntries(entries: WorkspaceFile[]) {
    const unique = new Map<string, WorkspaceFile>()
    for (const entry of entries) {
      if (validPath(entry.name)) unique.set(entry.name, entry)
    }
    if (!unique.size) {
      setMessage('No supported files found. Use relative paths and keep each file under 12 KB.')
      return
    }
    const replacedNames = new Set(unique.keys())
    const nextFiles = [...files.filter((file) => !replacedNames.has(file.name)), ...unique.values()]
    const totalBytes = nextFiles.reduce((total, file) => total + new TextEncoder().encode(file.content).byteLength, 0)
    if (totalBytes > MAX_WORKSPACE_BYTES) {
      setMessage('This workspace exceeds the 12 KB compiler request budget. Remove files or reduce their contents before importing.')
      return
    }
    onImport([...unique.values()])
    setMessage(`Imported ${unique.size} file${unique.size === 1 ? '' : 's'}.`)
  }

  async function handleInput(event: React.ChangeEvent<HTMLInputElement>) {
    if (event.target.files) importEntries(await readFiles(event.target.files))
    event.target.value = ''
  }

  function addFile(event: React.FormEvent) {
    event.preventDefault()
    const name = normalizePath(newName.trim())
    if (!validPath(name)) {
      setMessage('Enter a relative file path, such as src/helper.c.')
      return
    }
    if (files.some((file) => file.name === name)) {
      setMessage('That file already exists.')
      return
    }
    onAdd({ name, content: '' })
    setNewName('')
    setMessage('')
  }

  function commitRename() {
    if (!renameTarget) return
    const next = normalizePath(renameValue.trim())
    if (!validPath(next)) return setMessage('Use a valid relative file path.')
    if (files.some((file) => file.name === next && file.name !== renameTarget)) return setMessage('That filename is already in use.')
    onRename(renameTarget, next)
    setRenameTarget(null)
    setMessage('')
  }

  return (
    <aside
      className={`border-b border-white/10 bg-[#0b1119] lg:border-b-0 lg:border-r ${dragging ? 'ring-2 ring-inset ring-[#ffb100]' : ''}`}
      onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false) }}
      onDrop={async (event) => { event.preventDefault(); setDragging(false); if (event.dataTransfer.files.length) importEntries(await readFiles(event.dataTransfer.files)) }}
    >
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <span className="font-mono text-[10px] tracking-wider text-white/45">EXPLORER</span>
        <span className="font-mono text-[10px] text-white/25">{files.length} FILE{files.length === 1 ? '' : 'S'}</span>
      </div>

      <div className="space-y-1 px-3 py-3" aria-label="Workspace files">
        {files.map((file) => (
          <div key={file.name} className={`group flex items-center gap-1 border-l-2 ${activeFile === file.name ? 'border-[#ffb100] bg-white/[0.05]' : 'border-transparent hover:bg-white/[0.03]'}`}>
            <button type="button" onClick={() => onSelect(file.name)} className="flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-left text-xs text-white/70">
              <FileCode2 size={13} className="shrink-0 text-[#ffb100]" />
              <span className="truncate">{file.name}</span>
            </button>
            <button type="button" title={`Download ${file.name}`} aria-label={`Download ${file.name}`} onClick={() => downloadFile(file)} className="p-1.5 text-white/35 hover:text-[#ffb100]"><Download size={12} /></button>
            <button type="button" title={`Rename ${file.name}`} aria-label={`Rename ${file.name}`} onClick={() => { setRenameTarget(file.name); setRenameValue(file.name) }} className="p-1.5 text-white/35 hover:text-[#ffb100]"><Pencil size={12} /></button>
            <button type="button" title={`Delete ${file.name}`} aria-label={`Delete ${file.name}`} onClick={() => { if (window.confirm(`Delete ${file.name}?`)) onDelete(file.name) }} className="p-1.5 text-white/35 hover:text-[#e58b80]"><Trash2 size={12} /></button>
          </div>
        ))}
      </div>

      {renameTarget && <form className="space-y-2 border-t border-white/10 p-3" onSubmit={(event) => { event.preventDefault(); commitRename() }}>
        <label htmlFor="freestyle-rename" className="block font-mono text-[10px] text-white/45">RENAME FILE</label>
        <input id="freestyle-rename" autoFocus value={renameValue} onChange={(event) => setRenameValue(event.target.value)} className="w-full border border-white/20 bg-[#080c12] px-2 py-2 font-mono text-[11px] text-white" />
        <div className="flex gap-2"><button className="border border-[#ffb100] px-3 py-1.5 font-mono text-[10px] text-[#ffb100]" type="submit">SAVE</button><button className="px-3 py-1.5 font-mono text-[10px] text-white/50" type="button" onClick={() => setRenameTarget(null)}>CANCEL</button></div>
      </form>}

      <form className="border-t border-white/10 px-3 py-3" onSubmit={addFile}>
        <label htmlFor="new-freestyle-file" className="mb-2 block font-mono text-[10px] text-white/40">ADD FILE</label>
        <input id="new-freestyle-file" value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="src/helper.c" className="mb-2 w-full border border-white/15 bg-[#080c12] px-2 py-2 font-mono text-[11px] text-white outline-none placeholder:text-white/25 focus:border-[#ffb100]" />
        <button type="submit" className="flex w-full items-center justify-center gap-2 border border-white/15 px-2 py-2 font-mono text-[10px] text-white/65 hover:border-[#ffb100] hover:text-[#ffb100]"><FilePlus2 size={12} />ADD FILE</button>
      </form>

      <div className="grid grid-cols-2 gap-2 border-t border-white/10 px-3 py-3">
        <button type="button" onClick={() => fileInput.current?.click()} className="flex items-center justify-center gap-1.5 border border-white/15 px-2 py-2 font-mono text-[10px] text-white/60 hover:border-[#ffb100] hover:text-[#ffb100]"><FileInput size={12} />IMPORT FILES</button>
        <button type="button" onClick={() => folderInput.current?.click()} className="flex items-center justify-center gap-1.5 border border-white/15 px-2 py-2 font-mono text-[10px] text-white/60 hover:border-[#ffb100] hover:text-[#ffb100]"><FolderOpen size={12} />IMPORT FOLDER</button>
        <input ref={fileInput} hidden type="file" multiple onChange={handleInput} />
        <input ref={folderInput} hidden type="file" multiple {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)} onChange={handleInput} />
      </div>

      {dragging && <p className="px-4 pb-2 text-center font-mono text-[10px] text-[#ffb100]">DROP FILES TO IMPORT</p>}
      {message && <p role="status" className="px-4 pb-3 text-[10px] leading-4 text-white/55">{message}</p>}
      <div className="border-t border-white/10 px-4 py-4">
        <p className="font-mono text-[10px] text-white/35">WORKSPACE NOTES</p>
        <p className="mt-2 text-[10px] leading-4 text-white/40">Drop files or folders here. Imported files replace same-path files. The complete workspace must stay under 12 KB to fit the compiler request limit.</p>
      </div>
    </aside>
  )
}
