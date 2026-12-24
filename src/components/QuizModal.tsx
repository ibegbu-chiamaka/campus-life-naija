import { useEffect, useRef, useState } from 'react';
import type { QuizQuestion } from '../game/questions';

export interface QuizResult {
  score: number;
  total: number;
  answers: { q: QuizQuestion; picked: number | null; correct: boolean }[];
}

const PER_QUESTION_SECONDS = 25;

export default function QuizModal(props: {
  title: string;
  subtitle: string;
  questions: QuizQuestion[];
  onFinish: (r: QuizResult) => void;
}) {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(PER_QUESTION_SECONDS);
  const [answers, setAnswers] = useState<QuizResult['answers']>([]);
  const [done, setDone] = useState<QuizResult | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const q = props.questions[idx];

  useEffect(() => {
    setSeconds(PER_QUESTION_SECONDS);
    if (picked !== null || done) return;
    timerRef.current = setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setPicked(-1); // timed out
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [idx, picked, done]);

  if (!q && !done) return null;

  const choose = (i: number) => { if (picked === null) setPicked(i); };

  const next = () => {
    const entry = { q, picked: picked === -1 ? null : picked, correct: picked === q.answer };
    const all = [...answers, entry];
    setAnswers(all);
    setPicked(null);
    if (idx + 1 >= props.questions.length) {
      const result = {
        score: all.filter((a) => a.correct).length,
        total: props.questions.length,
        answers: all,
      };
      setDone(result);
    } else setIdx(idx + 1);
  };

  if (done) {
    const pct = Math.round((done.score / done.total) * 100);
    const grade = pct >= 70 ? 'A' : pct >= 60 ? 'B' : pct >= 50 ? 'C' : pct >= 45 ? 'D' : pct >= 40 ? 'E' : 'F';
    return (
      <section className="panel quiz" role="dialog" aria-label="Test results">
        <div className="panel-body">
          <p className="eyebrow">{props.title} · Results</p>
          <h2>{done.score}/{done.total} — Grade {grade} {pct >= 70 ? '🎉' : pct >= 50 ? '👍' : '📚'}</h2>
          <p className="muted">{pct >= 70
            ? 'Excellent! First class behaviour. The lecturer is impressed.'
            : pct >= 50 ? 'You passed. Small more reading and you will fly.'
            : 'No wahala — this is why we revise. Library is your friend.'}</p>
          <div className="quiz-review">
            {done.answers.map((a, i) => (
              <div key={a.q.id} className={`quiz-review-row ${a.correct ? 'right' : 'wrong'}`}>
                <strong>{a.correct ? '✅' : '❌'} Q{i + 1}. {a.q.q}</strong>
                <span>Correct answer: <b>{a.q.options[a.q.answer]}</b>
                  {a.picked !== null && !a.correct ? <> · You picked: {a.q.options[a.picked]}</> : null}
                  {a.picked === null ? ' · Time ran out' : ''}</span>
                <span className="muted">{a.q.explain}</span>
              </div>
            ))}
          </div>
          <button className="btn primary big wide" onClick={() => props.onFinish(done)}>
            Collect result & continue
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="panel quiz" role="dialog" aria-label={props.title}>
      <div className="panel-body">
        <p className="eyebrow">{props.title}</p>
        <div className="quiz-head">
          <h2>Question {idx + 1} of {props.questions.length}</h2>
          <span className={`quiz-timer ${seconds <= 6 && picked === null ? 'urgent' : ''}`}>
            ⏱ {picked === null ? `${seconds}s` : '—'}
          </span>
        </div>
        <p className="muted">{props.subtitle} · {q.course}</p>
        <div className="bar wide"><i style={{ width: `${(idx / props.questions.length) * 100}%` }} /></div>
        <p className="quiz-q">{q.q}</p>
        <div className="choices">
          {q.options.map((opt, i) => {
            const state = picked === null ? ''
              : i === q.answer ? 'correct'
              : i === picked ? 'wrong' : 'dim';
            return (
              <button key={i} className={`choice quiz-opt ${state}`}
                disabled={picked !== null} onClick={() => choose(i)}>
                <strong>{'ABCD'[i]}. {opt}</strong>
                {picked !== null && i === q.answer && <span>✅ Correct</span>}
                {picked !== null && i === picked && i !== q.answer && <span>❌ Not quite</span>}
              </button>
            );
          })}
        </div>
        {picked !== null && (
          <>
            <p className="speech">{picked === -1 ? '⏰ Time up! ' : ''}{q.explain}</p>
            <button className="btn primary big wide" onClick={next}>
              {idx + 1 >= props.questions.length ? 'See my result →' : 'Next question →'}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
