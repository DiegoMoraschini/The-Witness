import { useEffect, useRef, useState } from 'react';

const CELL = 80;
const PAD = 40;

const key = (n) => n.join(',');
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const adjacent = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
const edgeKey = (a, b) => [key(a), key(b)].sort().join('|');

// Cells next to cell [c, r], with the grid edge shared with each one
const neighbors = ([c, r]) => [
  [[c + 1, r], [[c + 1, r], [c + 1, r + 1]]],
  [[c - 1, r], [[c, r], [c, r + 1]]],
  [[c, r + 1], [[c, r + 1], [c + 1, r + 1]]],
  [[c, r - 1], [[c, r], [c + 1, r]]],
];

const cutSegments = (x1, y1, x2, y2, gap = 14) => {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const h = gap / 2;
  return [
    { x1, y1, x2: mx - ux * h, y2: my - uy * h },
    { x1: mx + ux * h, y1: my + uy * h, x2, y2 },
  ];
};

export default function LinePuzzle({ config, onSolved }) {
  const { cols, rows } = config;
  const starts = config.starts ?? [config.start];
  const ends = config.ends ?? [config.end];
  const width = PAD * 2 + cols * CELL;
  const height = PAD * 2 + rows * CELL;

  const broken = new Set((config.broken ?? []).map(([a, b]) => edgeKey(a, b)));
  const requiredNodes = config.dots ?? [];
  const requiredEdges = config.edgeDots ?? [];
  const squares = config.squares ?? [];
  const squareMap = new Map(squares.map((s) => [key(s.at), s.color]));

  const svgRef = useRef(null);
  const timerRef = useRef(null);
  const drawingRef = useRef(false);
  const draftRef = useRef(null);

  const [draft, setDraft] = useState(null);     // line being drawn
  const [result, setResult] = useState(null);   // finished line after a success or failure
  const [solved, setSolved] = useState(false);
  const [missed, setMissed] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const toPoint = (e) => {
    const rect = svgRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * width,
      y: ((e.clientY - rect.top) / rect.height) * height,
    };
  };

  const toNode = ({ x, y }) => {
    const col = Math.round((x - PAD) / CELL);
    const row = Math.round((y - PAD) / CELL);
    if (col < 0 || col > cols || row < 0 || row > rows) return null;
    return [col, row];
  };

  const px = ([c, r]) => [PAD + c * CELL, PAD + r * CELL];
  const isStart = (n) => starts.some((s) => same(s, n));
  const isEnd = (n) => ends.some((e) => same(e, n));

  const clearFeedback = () => {
    clearTimeout(timerRef.current);
    setResult(null);
    setMessage('');
    setMissed([]);
  };

  const showFailure = (line, text, missingKeys = []) => {
    clearTimeout(timerRef.current);
    setResult(line);
    setMessage(text);
    setMissed(missingKeys);
    timerRef.current = setTimeout(clearFeedback, 1500);
  };

  // Required dots and sections that the line doesn't cover
  const getMissing = (line) => {
    const visitedNodes = new Set(line.map(key));
    const visitedEdges = new Set();
    for (let i = 1; i < line.length; i++) {
      visitedEdges.add(edgeKey(line[i - 1], line[i]));
    }
    const missing = [];
    for (const n of requiredNodes) {
      if (!visitedNodes.has(key(n))) missing.push(`n:${key(n)}`);
    }
    for (const [a, b] of requiredEdges) {
      if (!visitedEdges.has(edgeKey(a, b))) missing.push(`e:${edgeKey(a, b)}`);
    }
    return missing;
  };

  // True if every region separated by the line contains only one color
  const regionsOK = (line) => {
    const walls = new Set();
    for (let i = 1; i < line.length; i++) {
      walls.add(edgeKey(line[i - 1], line[i]));
    }
    const seen = new Set();
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        if (seen.has(`${c},${r}`)) continue;
        seen.add(`${c},${r}`);
        let color = null;
        const stack = [[c, r]];
        while (stack.length) {
          const cell = stack.pop();
          const sq = squareMap.get(key(cell));
          if (sq) {
            if (color && color !== sq) return false;
            color = sq;
          }
          for (const [nb, edge] of neighbors(cell)) {
            const [nc, nr] = nb;
            if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
            if (walls.has(edgeKey(...edge))) continue;
            if (seen.has(key(nb))) continue;
            seen.add(key(nb));
            stack.push(nb);
          }
        }
      }
    }
    return true;
  };

  const onPointerDown = (e) => {
    if (solved) return;
    const p = toPoint(e);
    const s = starts.find((st) => {
      const [sx, sy] = px(st);
      return Math.hypot(p.x - sx, p.y - sy) <= CELL * 0.4;
    });
    if (!s) return;

    clearFeedback();
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    draftRef.current = [s];
    setDraft([s]);
  };

  const onPointerMove = (e) => {
    if (!drawingRef.current) return;
    const n = toNode(toPoint(e));
    if (!n) return;

    const d = draftRef.current;
    const head = d[d.length - 1];
    if (same(n, head)) return;

    // Moving back onto the previous node erases the last segment
    if (d.length > 1 && same(n, d[d.length - 2])) {
      d.pop();
      setDraft([...d]);
      return;
    }

    if (isEnd(head)) return;                  // stop once an exit is reached
    if (!adjacent(head, n)) return;
    if (broken.has(edgeKey(head, n))) return;
    if (isStart(n) || isEnd(n) === false && n && false) return;
    if (d.some((p) => same(p, n))) return;    // never cross itself

    d.push(n);
    setDraft([...d]);
  };

  const onPointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;

    const d = draftRef.current;
    draftRef.current = null;
    setDraft(null);

    const head = d[d.length - 1];

    if (!isEnd(head)) {
      showFailure(d, 'The line has to reach an exit.');
      return;
    }

    const missing = getMissing(d);
    if (missing.length > 0) {
      showFailure(d, 'You missed a required point.', missing);
      return;
    }

    if (!regionsOK(d)) {
      showFailure(d, 'Each region must contain only one color.');
      return;
    }

    setResult(d);
    setSolved(true);
    onSolved?.();
  };

  const edges = [];
  const nodes = [];
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      nodes.push([c, r]);
      if (c < cols) edges.push([[c, r], [c + 1, r]]);
      if (r < rows) edges.push([[c, r], [c, r + 1]]);
    }
  }

  const toPoints = (p) => p.map((n) => px(n).join(',')).join(' ');

  return (
    <>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className={`line-puzzle ${solved ? 'solved' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {squares.map((s) => {
          const cx = PAD + (s.at[0] + 0.5) * CELL;
          const cy = PAD + (s.at[1] + 0.5) * CELL;
          const size = CELL * 0.5;
          return (
            <rect
              key={`sq-${key(s.at)}`}
              x={cx - size / 2}
              y={cy - size / 2}
              width={size}
              height={size}
              rx={4}
              className={`square ${s.color}`}
            />
          );
        })}

        {edges.map(([a, b], i) => {
          const [x1, y1] = px(a);
          const [x2, y2] = px(b);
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
          const [x, y] = px(n);
          return <circle key={key(n)} cx={x} cy={y} r={6} className="node" />;
        })}

        {requiredNodes.map((n) => {
          const [x, y] = px(n);
          const k = `n:${key(n)}`;
          return (
            <circle
              key={k}
              cx={x}
              cy={y}
              r={9}
              className={`must ${missed.includes(k) ? 'missed' : ''}`}
            />
          );
        })}

        {requiredEdges.map(([a, b]) => {
          const [x1, y1] = px(a);
          const [x2, y2] = px(b);
          const k = `e:${edgeKey(a, b)}`;
          return (
            <circle
              key={k}
              cx={(x1 + x2) / 2}
              cy={(y1 + y2) / 2}
              r={9}
              className={`must ${missed.includes(k) ? 'missed' : ''}`}
            />
          );
        })}

        {draft && draft.length > 1 && (
          <polyline className="path" points={toPoints(draft)} />
        )}

        {result && (
          <polyline
            className={`path ${solved ? '' : 'failed'}`}
            points={toPoints(result)}
          />
        )}

        {starts.map((s) => {
          const [x, y] = px(s);
          return <circle key={`s-${key(s)}`} cx={x} cy={y} r={14} className="start" />;
        })}

        {ends.map((e) => {
          const [x, y] = px(e);
          return <circle key={`e-${key(e)}`} cx={x} cy={y} r={14} className="exit" />;
        })}
      </svg>
      <p className="feedback">{message}</p>
    </>
  );
}