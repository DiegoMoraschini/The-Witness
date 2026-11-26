import LinePuzzle from '../puzzles/LinePuzzle'

export default function PuzzleSlide({ title, hint, config, onSolved }) {
    return(
        <section className="slide puzzle-slide">
            <h2>{title}</h2>
            {hint && <p>{hint}</p>}
            <LinePuzzle config={config} onSolved={onSolved} />
        </section>
    )
}
