import { useState, useEffect } from 'react'
import TitleSlide from './slides/TitleSlide'
import PuzzleSlide from './slides/PuzzleSlide'
import EndSlide from './slides/EndSlide'
import { levels } from './puzzles/levels'
import "./App.css"

const slides = [
  TitleSlide,
  ...levels.map((level) => (props) => <PuzzleSlide {...level} {...props} />),
  EndSlide
]

export default function App() {
  const [current, setCurrent] = useState(0)
  const [unlocked, setUnlocked] = useState(1)
  const Slide = slides[current]

  const next = () => {
    if (current < slides.length - 1 && current < unlocked) setCurrent(current + 1)
  }
  const prev = () => {
    if (current > 0) setCurrent(current - 1)
  }
  const unlockNext = () => {
    setUnlocked((u) => Math.max(u, current + 1))
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight' || e.key === ' ') next();
      if (e.key === 'ArrowLeft') prev();
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return(
    <div className="deck">
      <Slide onSolved={unlockNext} />

      <nav className="controls">
        <button onClick={prev} disabled={current === 0}>←</button>
        <span>{current + 1} / {slides.length}</span>
        <button onClick={next} disabled={current >= unlocked}>→</button>
      </nav>
    </div>
  )
}
