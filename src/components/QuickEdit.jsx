import React, { useState, useMemo } from 'react'
import { availableCategories } from '../utils/quickEdit.js'
import { getValueAtPath, setValueAtPath } from '../utils/crypto.js'

function QuickEdit({ data, originalData, onChange }) {
  const [activeCategory, setActiveCategory] = useState('player')
  const [searchQuery, setSearchQuery] = useState('')
  const filteredCategories = useMemo(() => availableCategories(data, searchQuery), [data, searchQuery])
  const selected = filteredCategories.find(cat => cat.id === activeCategory) ?? filteredCategories[0]

  function handleFieldChange(path, value) {
    onChange(JSON.stringify(setValueAtPath(data, path, value), null, 2))
  }

  if (!data) {
    return <div className="quick-edit-invalid">Open a valid JSON object to use Quick Edit.</div>
  }

  return (
    <div className="quick-edit">
      <div className="quick-edit-search">
        <input
          type="text"
          placeholder="Search fields..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="quick-edit-search-input"
        />
      </div>

      <div className="quick-edit-tabs">
        {filteredCategories.map(cat => (
          <button
            key={cat.id}
            className={`quick-edit-tab ${selected?.id === cat.id ? 'active' : ''}`}
            onClick={() => setActiveCategory(cat.id)}
            title={cat.label}
          >
            <span className="tab-icon">{cat.icon}</span>
            <span className="tab-label">{cat.label}</span>
          </button>
        ))}
      </div>

      <div className="quick-edit-fields">
        {!selected && <p>{searchQuery.trim() ? 'No matching fields.' : 'No recognized fields in this save. Use the JSON editor.'}</p>}
        {selected?.fields.map(field => {
          const currentVal = getValueAtPath(data, field.path)
          const originalVal = originalData ? getValueAtPath(originalData, field.path) : undefined
          const isChanged = originalVal !== undefined && JSON.stringify(currentVal) !== JSON.stringify(originalVal)
          return (
            <div key={field.path} className={`quick-edit-field ${isChanged ? 'field-changed' : ''}`}>
              <div className="field-label-row">
                <label className="field-label" htmlFor={field.path} title={field.description}>
                  {field.label}
                </label>
                {isChanged && <span className="field-changed-badge" title={`Original: ${JSON.stringify(originalVal)}`}>modified</span>}
              </div>
              {field.description && <div className="field-description">{field.description}</div>}
              <FieldInput
                field={field}
                value={currentVal}
                onChange={(val) => handleFieldChange(field.path, val)}
              />
              <div className="field-path" title="JSON path">{field.path}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function FieldInput({ field, value, onChange }) {
  if (field.type === 'number') {
    return (
      <div className="field-input-row">
        <input
          id={field.path}
          type="number"
          className="field-input"
          value={value ?? ''}
          min={field.min}
          max={field.max}
          step={1}
          onFocus={e => e.target.select()}
          onChange={e => {
            const input = e.target
            if (input.validity.valid && Number.isSafeInteger(input.valueAsNumber)) {
              onChange(input.valueAsNumber)
            }
          }}
        />
        {field.min !== undefined && field.max !== undefined && (
          <span className="field-range">{field.min}–{field.max}</span>
        )}
      </div>
    )
  }

  if (field.type === 'boolean') {
    return (
      <div className="field-input-row">
        <label className="field-toggle">
          <input
            id={field.path}
            type="checkbox"
            checked={!!value}
            onChange={e => onChange(e.target.checked)}
          />
          <span className="toggle-slider" />
          <span className="toggle-label">{value ? 'Yes' : 'No'}</span>
        </label>
      </div>
    )
  }

  if (field.type === 'string') {
    return (
      <input
        id={field.path}
        type="text"
        className="field-input"
        value={value ?? ''}
        onChange={e => onChange(e.target.value)}
      />
    )
  }

  // For array/object types, show a summary with expand option
  if (field.type === 'array' || field.type === 'object') {
    const display = value === null || value === undefined
      ? 'null'
      : field.type === 'array'
        ? `Array[${Array.isArray(value) ? value.length : 0}]`
        : `Object{${typeof value === 'object' && value !== null ? Object.keys(value).length : 0}}`
    return (
      <div className="field-input-row">
        <span className="field-composite">{display}</span>
        <span className="field-hint">Edit in JSON editor</span>
      </div>
    )
  }

  return (
    <input
      type="text"
      className="field-input"
      value={value ?? ''}
      onChange={e => onChange(e.target.value)}
    />
  )
}

export default QuickEdit
