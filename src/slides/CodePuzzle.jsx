import { useState } from 'react'

const SOLUTION = '1984'

export default function CodePuzzle({ onSolved }) {
  const [value, setValue] = useState('')
  const [feedback, setFeedback] = useState('')

  const check = () => {
    if (value.trim() === SOLUTION) {
      setFeedback('The door opens.')
      onSolved()
    } else {
      setFeedback('Nothing happens.')
    }
  };

  return (
    <section className="slide">
      <h2>Find the code</h2>
      <p>The door needs four digits. Each one is hidden in the room.</p>
      <div className="puzzle">
        <input
          type="text"
          maxLength={4}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && check()}
          placeholder="????"
        />
        <button onClick={check}>Check</button>
        <p>{feedback}</p>
      </div>
    </section>
  );
}