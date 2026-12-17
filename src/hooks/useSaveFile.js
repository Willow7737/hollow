import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { decode, encode, downloadData, validateJson, computeDiff } from '../utils/crypto.js'
import { addToHistory } from '../utils/history.js'

export function useSaveFile() {
  const [gameFile, setGameFile] = useState('')
  const [gameFileOriginal, setGameFileOriginal] = useState('')
  const [gameFileName, setGameFileName] = useState('')
  const [fileId, setFileId] = useState(0)
  const [switchMode, setSwitchMode] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [lastExport, setLastExport] = useState('')
  const fileInputRef = useRef(null)
  const requestId = useRef(0)
  const editing = fileId > 0

  const validation = useMemo(() => validateJson(gameFile), [gameFile])
  const originalData = useMemo(() => gameFileOriginal ? JSON.parse(gameFileOriginal) : null, [gameFileOriginal])
  const changes = useMemo(() => {
    if (!validation.valid || gameFile === gameFileOriginal) return []
    return computeDiff(originalData, validation.data)
  }, [gameFile, gameFileOriginal, originalData, validation])

  // Compare the actual export, so formatting alone never prompts for a backup.
  const compact = useMemo(() => validation.valid ? JSON.stringify(validation.data) : null,
    [validation])
  const dirty = editing && compact !== lastExport && (!validation.valid || changes.length > 0)
  const dirtyRef = useRef(dirty)
  dirtyRef.current = dirty

  useEffect(() => {
    if (!dirty) return
    function warn(event) {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const openJson = useCallback((text, name) => {
    const data = JSON.parse(text)
    const formatted = JSON.stringify(data, null, 2)
    if (dirtyRef.current && !window.confirm('Discard your unsaved changes and open this file?')) return
    setGameFile(formatted)
    setGameFileOriginal(formatted)
    setLastExport(JSON.stringify(data))
    setGameFileName(name || 'save.dat')
    setFileId(id => id + 1)
    return formatted
  }, [])

  const loadHistory = useCallback((text, name) => {
    requestId.current++
    try {
      return !!openJson(text, name)
    } catch {
      window.alert('This history entry contains invalid JSON. Open your backup file instead.')
      return false
    }
  }, [openJson])

  const handleFileChange = useCallback(async (files) => {
    const file = files?.[0]
    if (!file) return
    const id = ++requestId.current
    if (fileInputRef.current) fileInputRef.current.value = ''
    try {
      const bytes = await file.arrayBuffer()
      if (id !== requestId.current) return
      const text = switchMode ? new TextDecoder().decode(bytes) : decode(new Uint8Array(bytes))
      const formatted = openJson(text, file.name)
      if (formatted) addToHistory(formatted, file.name)
    } catch (error) {
      if (id !== requestId.current) return
      const hint = switchMode ? 'Turn off Switch mode for encrypted PC saves.' : 'Turn on Switch mode for plain JSON.'
      window.alert(`Could not open the file. ${hint}\n\n${error.message}`)
    }
  }, [switchMode, openJson])

  function handleReset() {
    if (dirty && !window.confirm('Discard your unsaved changes and reset to the original file?')) return
    setGameFile(gameFileOriginal)
  }

  function download(plain) {
    if (!validation.valid) return
    try {
      if (plain) downloadData(compact, 'plain.dat')
      else downloadData(encode(compact), gameFileName || 'user1.dat')
      setLastExport(compact)
    } catch (error) {
      window.alert(`Could not download this save.\n\n${error.message}`)
    }
  }

  return {
    gameFile, gameFileName, editing, fileId, switchMode, dragging, dirty,
    data: validation.data, originalData,
    jsonError: validation.valid ? null : validation,
    jsonValid: validation.valid,
    changes, fileInputRef, setDragging, setSwitchMode,
    handleEditorChange: setGameFile,
    handleFileChange, handleReset, loadHistory,
    handleDownloadEncrypted: () => download(false),
    handleDownloadSwitch: () => download(true),
    handleFormat: () => validation.valid && setGameFile(JSON.stringify(validation.data, null, 2)),
    handleMinify: () => validation.valid && setGameFile(compact),
  }
}
