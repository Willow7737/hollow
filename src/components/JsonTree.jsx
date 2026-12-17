import React, { useState, useCallback } from 'react'
import { formatPath } from '../utils/crypto.js'

function JsonTree({ data, originalData, onNavigate, expandedPaths, togglePath }) {
  if (data === null || data === undefined) {
    return <div className="tree-empty">No data loaded</div>
  }

  return (
    <div className="json-tree">
      <TreeNode
        name="root"
        value={data}
        originalValue={originalData}
        path={[]}
        onNavigate={onNavigate}
        expandedPaths={expandedPaths}
        togglePath={togglePath}
        depth={0}
      />
    </div>
  )
}

function TreeNode({ name, value, originalValue, path, onNavigate, expandedPaths, togglePath, depth }) {
  const pathId = JSON.stringify(path)
  const isExpanded = expandedPaths.has(pathId)
  const isChanged = originalValue !== undefined && JSON.stringify(value) !== JSON.stringify(originalValue)

  if (value === null) {
    return (
      <TreeLine name={name} path={path} isChanged={isChanged} onNavigate={onNavigate} depth={depth}>
        <span className="tree-value tree-null">null</span>
      </TreeLine>
    )
  }

  if (typeof value === 'boolean') {
    return (
      <TreeLine name={name} path={path} isChanged={isChanged} onNavigate={onNavigate} depth={depth}>
        <span className={`tree-value tree-boolean ${isChanged ? 'changed' : ''}`}>{value.toString()}</span>
      </TreeLine>
    )
  }

  if (typeof value === 'number') {
    return (
      <TreeLine name={name} path={path} isChanged={isChanged} onNavigate={onNavigate} depth={depth}>
        <span className={`tree-value tree-number ${isChanged ? 'changed' : ''}`}>{value}</span>
      </TreeLine>
    )
  }

  if (typeof value === 'string') {
    const display = value.length > 60 ? value.substring(0, 57) + '...' : value
    return (
      <TreeLine name={name} path={path} isChanged={isChanged} onNavigate={onNavigate} depth={depth}>
        <span className={`tree-value tree-string ${isChanged ? 'changed' : ''}`}>"{display}"</span>
      </TreeLine>
    )
  }

  if (Array.isArray(value)) {
    const entries = value
    return (
      <div className="tree-node">
        <TreeLine
          name={name}
          path={path}
          isChanged={isChanged}
          onNavigate={onNavigate}
          depth={depth}
          expandable
          isExpanded={isExpanded}
          onToggle={() => togglePath(pathId)}
          count={entries.length}
          typeLabel="Array"
        />
        {isExpanded && entries.map((item, i) => (
          <TreeNode
            key={i}
            name={String(i)}
            value={item}
            originalValue={originalValue?.[i]}
            path={[...path, i]}
            onNavigate={onNavigate}
            expandedPaths={expandedPaths}
            togglePath={togglePath}
            depth={depth + 1}
          />
        ))}
      </div>
    )
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value)
    return (
      <div className="tree-node">
        <TreeLine
          name={name}
          path={path}
          isChanged={isChanged}
          onNavigate={onNavigate}
          depth={depth}
          expandable
          isExpanded={isExpanded}
          onToggle={() => togglePath(pathId)}
          count={entries.length}
          typeLabel="Object"
        />
        {isExpanded && entries.map(([key, val]) => (
          <TreeNode
            key={key}
            name={key}
            value={val}
            originalValue={originalValue?.[key]}
            path={[...path, key]}
            onNavigate={onNavigate}
            expandedPaths={expandedPaths}
            togglePath={togglePath}
            depth={depth + 1}
          />
        ))}
      </div>
    )
  }

  return null
}

function TreeLine({ name, path, isChanged, onNavigate, depth, expandable, isExpanded, onToggle, count, typeLabel, children }) {
  return (
    <div
      className={`tree-line ${isChanged ? 'tree-changed' : ''} ${expandable ? 'tree-expandable' : 'tree-leaf'}`}
      style={{ paddingLeft: `${depth * 16 + 4}px` }}
    >
      {expandable ? (
        <button className="tree-toggle" onClick={onToggle} title={isExpanded ? 'Collapse' : 'Expand'}>
          <span className={`tree-arrow ${isExpanded ? 'tree-arrow-open' : ''}`}>▶</span>
        </button>
      ) : (
        <span className="tree-toggle-spacer" />
      )}
      <button className="tree-key" onClick={() => onNavigate(path)} title={`Path: ${formatPath(path)}`}>
        {name}
      </button>
      {expandable && (
        <span className="tree-badge">{typeLabel}({count})</span>
      )}
      {children && <span className="tree-value-container">{children}</span>}
    </div>
  )
}

// Hook to manage expanded paths
export function useJsonTree() {
  const [expandedPaths, setExpandedPaths] = useState(new Set(['[]']))

  const togglePath = useCallback((path) => {
    setExpandedPaths(prev => {
      const next = new Set(prev)
      if (next.has(path)) {
        next.delete(path)
      } else {
        next.add(path)
      }
      return next
    })
  }, [])

  const expandAll = useCallback((data) => {
    const paths = new Set(['[]'])
    function walk(obj, path) {
      if (obj && typeof obj === 'object') {
        paths.add(JSON.stringify(path))
        if (Array.isArray(obj)) {
          obj.forEach((item, i) => walk(item, [...path, i]))
        } else {
          Object.entries(obj).forEach(([key, val]) => {
            walk(val, [...path, key])
          })
        }
      }
    }
    walk(data, [])
    setExpandedPaths(paths)
  }, [])

  const collapseAll = useCallback(() => {
    setExpandedPaths(new Set(['[]']))
  }, [])

  return { expandedPaths, togglePath, expandAll, collapseAll }
}

export default JsonTree
