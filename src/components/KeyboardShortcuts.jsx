import React from 'react'

const SHORTCUTS = [
  { category: 'General', items: [
    { keys: ['Ctrl', 'F'], description: 'Search and replace' },
    { keys: ['Ctrl', 'G'], description: 'Go to line' },
    { keys: ['Ctrl', 'Z'], description: 'Undo' },
    { keys: ['Ctrl', 'Shift', 'Z'], description: 'Redo' },
    { keys: ['Ctrl', 'S'], description: 'Download encrypted PC save' },
    { keys: ['Ctrl', 'Shift', 'S'], description: 'Download plain Switch save' },
  ]},
  { category: 'Editor', items: [
    { keys: ['Tab'], description: 'Indent' },
    { keys: ['Shift', 'Tab'], description: 'Dedent' },
    { keys: ['Ctrl', 'D'], description: 'Select next occurrence' },
    { keys: ['Ctrl', 'Shift', '['], description: 'Fold code' },
    { keys: ['Ctrl', 'Shift', ']'], description: 'Unfold code' },
    { keys: ['Ctrl', 'Alt', '['], description: 'Fold all' },
    { keys: ['Ctrl', 'Alt', ']'], description: 'Unfold all' },
    { keys: ['Ctrl', 'Space'], description: 'Autocomplete' },
  ]},
  { category: 'Selection', items: [
    { keys: ['Ctrl', 'L'], description: 'Select line' },
    { keys: ['Ctrl', 'A'], description: 'Select all' },
    { keys: ['Shift', '↑/↓'], description: 'Extend selection' },
    { keys: ['Ctrl', 'Alt', '↑/↓'], description: 'Add cursor above/below' },
  ]},
  { category: 'Navigation', items: [
    { keys: ['Ctrl', 'Home'], description: 'Go to start' },
    { keys: ['Ctrl', 'End'], description: 'Go to end' },
  ]},
]

function KeyboardShortcuts({ onClose }) {
  return (
    <div className="shortcuts-overlay" onClick={onClose}>
      <div className="shortcuts-modal" onClick={e => e.stopPropagation()}>
        <div className="shortcuts-header">
          <h2>Keyboard Shortcuts</h2>
          <button className="shortcuts-close" onClick={onClose}>×</button>
        </div>
        <div className="shortcuts-content">
          {SHORTCUTS.map(cat => (
            <div key={cat.category} className="shortcuts-category">
              <h3>{cat.category}</h3>
              <div className="shortcuts-list">
                {cat.items.map((item, i) => (
                  <div key={i} className="shortcut-row">
                    <span className="shortcut-keys">
                      {item.keys.map((key, ki) => (
                        <React.Fragment key={ki}>
                          {ki > 0 && <span className="shortcut-plus">+</span>}
                          <kbd>{key}</kbd>
                        </React.Fragment>
                      ))}
                    </span>
                    <span className="shortcut-desc">{item.description}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function ShortcutsButton({ onClick }) {
  return (
    <button className="shortcuts-btn" onClick={onClick} title="Keyboard shortcuts">
      ⌨️
    </button>
  )
}

export default KeyboardShortcuts
