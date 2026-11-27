import { useEffect, useRef, useState } from 'react'

const CELL = 80
const PAD = 40

const same = (a, b) => a[0] === b[0] && a[1] === b[1]
const adjacent = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1
const edgeKey = (a, b) => [a, b].map((p) => p.join(',')).sort().join('|')

const cutSegments = (x1, y1, x2, y2, gap = 14) => {
    const len = Math.hypot(x2 - x1, y2 - y1)
    const ux = (x2 - x1) / len
    const uy = (y2 - y1) / len
    const mx = (x1 + x2) / 2
    const my = (y1 + y2) / 2
    const h = gap / 2
    return [
        { x1, y1, x2: mx - ux * h, y2: my - uy * h },
        { x1: mx + ux * h, y1: my + uy * h, x2, y2 },
    ]
}

export default function LinePuzzle({ config, onSolved }) {
  const { cols, rows, start, end } = config
  const width = PAD * 2 + cols * CELL
  const height = PAD * 2 + rows * CELL

  const broken = new Set((config.broken ?? []).map(([a, b]) => edgeKey(a, b)))
  const requiredNodes = config.dots ?? []
  const requiredEdges = config.edgeDots ?? []

  const svgRef = useRef(null)
  const timerRef = useRef(null)
  const [path, setPath] = useState([])
  const [drawing, setDrawing] = useState(false)
  const [solved, setSolved] = useState(false)
  const [missed, setMissed] = useState([])
  const [failed, setFailed] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => () => clearTimeout(timerRef.current), [])

  const toPoint = (e) => {
    const rect = svgRef.current.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * width,
      y: ((e.clientY - rect.top) / rect.height) * height,
    }
  }

  const toNode = ({ x, y }) => {
    const col = Math.round((x - PAD) / CELL)
    const row = Math.round((y - PAD) / CELL)
    if (col < 0 || col > cols || row < 0 || row > rows) return null
    return [col, row]
  }

  const onPointerDown = (e) => {
    if (solved) return
    const p = toPoint(e)
    const startX = PAD + start[0] * CELL
    const startY = PAD + start[1] * CELL
    if (Math.hypot(p.x - startX, p.y - startY) > CELL * 0.4) return

    clearTimeout(timerRef.current)
    setFailed(false)
    setMissed([])
    setMessage(' ')

    e.currentTarget.setPointerCapture(e.pointerId)
    setPath([start])
    setDrawing(true)
  }

  const onPointerMove = (e) => {
    if (!drawing) return
    const n = toNode(toPoint(e))
    if (!n) return
    const head = path[path.length - 1]
    if (same(n, head)) return

    if (path.length > 1 && same(n, path[path.length - 2])) {
      setPath(path.slice(0, -1))
    } else if (
      adjacent(head, n) &&
      !broken.has(edgeKey(head, n)) &&
      !path.some((p) => same(p, n))
    ) {
      setPath([...path, n]);
    }
  }

  const getMissing = () => {
    const visitedNodes = new Set(path.map((p) => p.join(',')))
    const visitedEdges = new Set()
    for (let i = 1; i < path.length; i++) {
      visitedEdges.add(edgeKey(path[i - 1], path[i]))
    }
    const missing = []
    for (const n of requiredNodes) {
      if (!visitedNodes.has(n.join(','))) missing.push(`n:${n.join(',')}`)
    }
    for (const [a, b] of requiredEdges) {
      if (!visitedEdges.has(edgeKey(a, b))) missing.push(`e:${edgeKey(a, b)}`)
    }
    return missing
  }

  const showFailure = (text, missingKeys = []) => {
    clearTimeout(timerRef.current)
    setMessage(text)
    setMissed(missingKeys)
    setFailed(true)
    timerRef.current = setTimeout(() => {
        setPath([])
        setMessage('')
        setMissed([])
        setFailed(false)
    }, 1500)
  }

  const onPointerUp = () => {
    if (!drawing) return
    setDrawing(false)
    const head = path[path.length - 1]

    if (!head || !same(head, end)) {
      showFailure('The line has to reach the exit.')
      return
    }

    const missing = getMissing()
    if (missing.length > 0) {
      showFailure('You missed a required point.', missing)
      return
    }

    setSolved(true)
    onSolved?.()
  }

  const edges = []
  const nodes = []
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      nodes.push([c, r])
      if (c < cols) edges.push([[c, r], [c + 1, r]])
      if (r < rows) edges.push([[c, r], [c, r + 1]])
    }
  }

  const px = ([c, r]) => [PAD + c * CELL, PAD + r * CELL]

  return (
    <>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className={`line-puzzle ${solved ? 'solved' : ''} ${failed ? 'failed' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {edges.map(([a, b], i) => {
          const [x1, y1] = px(a)
          const [x2, y2] = px(b)
          if (broken.has(edgeKey(a, b))) {
            const [s1, s2] = cutSegments(x1, y1, x2, y2);
            return (
              <g key={i}>
                <line {...s1} className="edge" />
                <line {...s2} className="edge" />
              </g>
            );
          }
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="edge" />;
        })}

        {nodes.map((n) => {
          const [x, y] = px(n)
          return <circle key={n.join(',')} cx={x} cy={y} r={6} className="node" />;
        })}

        {requiredNodes.map((n) => {
          const [x, y] = px(n)
          const key = `n:${n.join(',')}`
          return (
            <circle
              key={key}
              cx={x}
              cy={y}
              r={9}
              className={`must ${missed.includes(key) ? 'missed' : ''}`}
            />
          )
        })}

        {requiredEdges.map(([a, b]) => {
          const [x1, y1] = px(a)
          const [x2, y2] = px(b)
          const key = `e:${edgeKey(a, b)}`
          return (
            <circle
              key={key}
              cx={(x1 + x2) / 2}
              cy={(y1 + y2) / 2}
              r={9}
              className={`must ${missed.includes(key) ? 'missed' : ''}`}
            />
          )
        })}

        {path.length > 1 && (
          <polyline
            className="path"
            points={path.map((n) => px(n).join(',')).join(' ')}
          />
        )}

        <circle cx={px(start)[0]} cy={px(start)[1]} r={14} className="start" />
        <circle cx={px(end)[0]} cy={px(end)[1]} r={14} className="exit" />
      </svg>
      <p className="feedback">{message}</p>
    </>
  );
}