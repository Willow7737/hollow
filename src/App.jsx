import React, { useState, useCallback, useEffect, useRef } from 'react'
import JsonTree, { useJsonTree } from './components/JsonTree.jsx'
import QuickEdit from './components/QuickEdit.jsx'
import HistoryPanel from './components/HistoryPanel.jsx'
import DiffPanel from './components/DiffPanel.jsx'
import StatusBar from './components/StatusBar.jsx'
import KeyboardShortcuts, { ShortcutsButton } from './components/KeyboardShortcuts.jsx'
import { useTheme } from './hooks/useTheme.js'
import { useSaveFile } from './hooks/useSaveFile.js'
import './App.css'

const CodeMirrorEditor = React.lazy(() => import('./components/CodeMirrorEditor.jsx'))

function App() {
  const { theme, toggleTheme } = useTheme()
  const save = useSaveFile()
  const treeState = useJsonTree()
  const [showTree, setShowTree] = useState(false)
  const [showQuickEdit, setShowQuickEdit] = useState(false)
  const [showDiff, setShowDiff] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [position, setPosition] = useState({ line: 1, col: 1, totalLines: 0 })
  const editorRef = useRef(null)

  useEffect(() => {
    const handler = (e) => {
      if (e.defaultPrevented) return
      if (save.editing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (e.shiftKey) save.handleDownloadSwitch()
        else save.handleDownloadEncrypted()
      }
      if (e.key === 'Escape') setShowShortcuts(false)
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey &&
          !e.target.isContentEditable && !e.target.matches?.('input, textarea')) {
        setShowShortcuts(prev => !prev)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [save])

  const { setDragging, handleFileChange } = save
  useEffect(() => {
    let dragIndex = 0
    const onDragOver = (e) => {
      if (e.dataTransfer.types.includes('Files')) e.preventDefault()
    }
    const onDragEnter = (e) => {
      if (!e.dataTransfer.types.includes('Files')) return
      e.preventDefault()
      if (++dragIndex === 1) setDragging(true)
    }
    const onDragLeave = () => {
      if (dragIndex > 0 && --dragIndex === 0) setDragging(false)
    }
    const onDrop = (e) => {
      if (!e.dataTransfer.files.length) return
      e.preventDefault()
      e.stopPropagation()
      dragIndex = 0
      setDragging(false)
      handleFileChange(e.dataTransfer.files)
    }
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('dragenter', onDragEnter)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('drop', onDrop, true)
    return () => {
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('dragenter', onDragEnter)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('drop', onDrop, true)
    }
  }, [handleFileChange, setDragging])

  const handleNavigateToPath = useCallback(parts => editorRef.current?.navigate(parts), [])

  return (
    <div className={`app ${theme}`} data-theme={theme}>
      {save.dragging && (
        <div className="drag-overlay">
          <div className="drag-overlay-content">
            <div className="drag-icon">📁</div>
            <div className="drag-text">Drop your save file here</div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="app-header">
        <div className="header-left">
          <h1 className="app-title">Hollow Knight Save Editor</h1>
          <p className="app-subtitle">Modify and convert Hollow Knight save files in your browser</p>
        </div>
        <div className="header-right">
          <ShortcutsButton onClick={() => setShowShortcuts(true)} />
          <button className="theme-toggle" onClick={toggleTheme} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
        </div>
      </header>

      {/* Instructions & File Select */}
      {!save.editing && (
        <div className="intro-section">
          <div className="intro-card">
            <p className="intro-description">
              This online tool allows you to modify a Hollow Knight save file. You can also use this to convert your PC save to and from a Switch save.
            </p>
            <div className="intro-steps">
              <div className="intro-step">
                <span className="step-number">1</span>
                <span className="step-text">Make a backup of your original file</span>
              </div>
              <div className="intro-step">
                <span className="step-number">2</span>
                <span className="step-text">Select or drag in the save file you want to modify</span>
              </div>
              <div className="intro-step">
                <span className="step-number">3</span>
                <span className="step-text">Edit using the JSON editor, tree view, or quick edit panel</span>
              </div>
              <div className="intro-step">
                <span className="step-number">4</span>
                <span className="step-text">Download your modified save file</span>
              </div>
            </div>

            <div className="file-select-area">
              <button className="file-select-btn" onClick={() => save.fileInputRef.current?.click()}>
                Select File
              </button>
              <label className="switch-mode-toggle">
                <input
                  type="checkbox"
                  checked={save.switchMode}
                  onChange={e => save.setSwitchMode(e.target.checked)}
                />
                <span className="switch-mode-slider" />
                <span className="switch-mode-label">Nintendo Switch Mode</span>
              </label>
            </div>

            <div className="source-link">
              <a href="https://github.com/Willow7737/hollow" target="_blank" rel="noopener noreferrer">
                View source on GitHub
              </a>
            </div>
          </div>

          <HistoryPanel onLoad={save.loadHistory} />
        </div>
      )}

      <input
        ref={save.fileInputRef}
        type="file"
        style={{ position: 'fixed', opacity: 0, left: 0, top: 0, width: 0, height: 0 }}
        onChange={e => save.handleFileChange(e.target.files)}
      />

      {/* Editor Section */}
      {save.editing && (
        <div className="editor-section">
          {/* Toolbar */}
          <div className="editor-toolbar">
            <div className="toolbar-left">
              <span className="toolbar-filename">{save.gameFileName}</span>
              {save.dirty && <span className="unsaved">Unsaved</span>}
              {!save.jsonValid && <span className="toolbar-error">Invalid JSON</span>}
              {save.changes.length > 0 && (
                <button className="toolbar-changes" aria-expanded={showDiff} onClick={() => setShowDiff(!showDiff)}>
                  {save.changes.length} change{save.changes.length !== 1 ? 's' : ''}
                </button>
              )}
            </div>
            <div className="toolbar-right">
              <button
                className="toolbar-btn"
                onClick={() => save.fileInputRef.current?.click()}
                title="Open another file"
              >
                Open
              </button>
              <button
                className="toolbar-btn"
                onClick={() => { save.setSwitchMode(!save.switchMode) }}
                title={save.switchMode ? 'Switch to PC mode' : 'Switch to Switch mode'}
              >
                {save.switchMode ? 'PC Mode' : 'Switch Mode'}
              </button>
              <div className="toolbar-separator" />
              <button className="toolbar-btn" onClick={() => setShowTree(!showTree)} title="Toggle JSON tree view">
                🌳 Tree
              </button>
              <button className="toolbar-btn" onClick={() => setShowQuickEdit(!showQuickEdit)} title="Toggle quick edit panel">
                ⚡ Quick
              </button>
              <div className="toolbar-separator" />
              <button className="toolbar-btn" disabled={!save.jsonValid} onClick={save.handleFormat} title="Format JSON (pretty print)">
                Format
              </button>
              <button className="toolbar-btn" disabled={!save.jsonValid} onClick={save.handleMinify} title="Minify JSON">
                Minify
              </button>
              <button className="toolbar-btn" onClick={save.handleReset} title="Reset to original">
                ↺ Reset
              </button>
              <div className="toolbar-separator" />
              <button className="toolbar-btn primary" disabled={!save.jsonValid} onClick={save.handleDownloadEncrypted} title="Download encrypted PC save (Ctrl+S)">
                ⬇ PC Save
              </button>
              <button className="toolbar-btn" disabled={!save.jsonValid} onClick={save.handleDownloadSwitch} title="Download plain text Switch save (Ctrl+Shift+S)">
                ⬇ Switch
              </button>
            </div>
          </div>

          {/* Main Editor Area */}
          <div className="editor-main">
            {/* Side Panels */}
            {showTree && (
              <div className="side-panel tree-panel">
                <div className="side-panel-header">
                  <h3>JSON Tree</h3>
                  <div className="side-panel-actions">
                    <button onClick={() => save.data && treeState.expandAll(save.data)} title="Expand all">⊕</button>
                    <button onClick={treeState.collapseAll} title="Collapse all">⊖</button>
                    <button onClick={() => setShowTree(false)} title="Close">✕</button>
                  </div>
                </div>
                <div className="side-panel-content">
                  <JsonTree
                    data={save.data}
                    originalData={save.originalData}
                    onNavigate={handleNavigateToPath}
                    expandedPaths={treeState.expandedPaths}
                    togglePath={treeState.togglePath}
                  />
                </div>
              </div>
            )}

            {/* CodeMirror Editor */}
            <div className="editor-container">
              <React.Suspense fallback={<p role="status">Loading editor…</p>}>
                <CodeMirrorEditor
                  key={save.fileId}
                  ref={editorRef}
                  value={save.gameFile}
                  onChange={save.handleEditorChange}
                  onPosition={setPosition}
                  theme={theme}
                  jsonValid={save.jsonValid}
                />
              </React.Suspense>
            </div>

            {/* Quick Edit Panel */}
            {showQuickEdit && (
              <div className="side-panel quickedit-panel">
                <div className="side-panel-header">
                  <h3>Quick Edit</h3>
                  <button onClick={() => setShowQuickEdit(false)} title="Close">✕</button>
                </div>
                <div className="side-panel-content">
                  <QuickEdit
                    key={save.fileId}
                    data={save.data}
                    originalData={save.originalData}
                    onChange={save.handleEditorChange}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Diff Panel (collapsible below editor) */}
          {showDiff && save.changes.length > 0 && (
            <div className="diff-section">
              <DiffPanel changes={save.changes} onNavigate={handleNavigateToPath} />
            </div>
          )}

          {/* Status Bar */}
          <StatusBar
            jsonValid={save.jsonValid}
            jsonError={save.jsonError}
            changes={save.changes}
            gameFileName={save.gameFileName}
            {...position}
          />
        </div>
      )}

      {/* History at bottom */}
      {save.editing && <HistoryPanel key={save.fileId} onLoad={save.loadHistory} />}

      {/* Keyboard Shortcuts Modal */}
      {showShortcuts && <KeyboardShortcuts onClose={() => setShowShortcuts(false)} />}
    </div>
  )
}

export default App
