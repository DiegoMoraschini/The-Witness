import { useRef, useState } from "react"

const CELL = 80
const PAD = 40

const same = (a,b) => a[0] === b[0] && a[1] === b[1]
const adjacent = (a,b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1

export default function LinePuzzle({ config, onSolved }) {
    const { cols, rows, start, end } = config
    const width = PAD * 2 + cols * CELL
    const height = PAD * 2 + rows * CELL

    const svgRef = useRef(null)
    const [path, setPath] = useState([])
    const [drawing, setDrawing] = useState(false)
    const [solved, setSolved] = useState(false)

    const toPoint = (e) => {
        const rect = svgRef.current.getBoundingClientRect()
        return {
            x: ((e.clientX - rect.left) / rect.width) * width,
            y: ((e.clientY - rect.top) / rect.height) * height
        }
    }
}