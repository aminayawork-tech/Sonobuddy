'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Check, X, Lightbulb, ArrowRight } from 'lucide-react';
import type { QuizQuestion } from '@/lib/blogQuiz';

// Practice questions inside a blog post: tap an answer, see the explanation,
// and get a score once every question in the post is answered.

interface QuizState {
  answers: Record<string, string>;
  choose: (q: QuizQuestion, letter: string) => void;
  ids: string[];
  correct: Record<string, string>;
}

const QuizContext = createContext<QuizState | null>(null);

/** Wraps a post so its quiz blocks share one score. */
export function QuizProvider({ correct, children }: { correct: Record<string, string>; children: ReactNode }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const choose = (q: QuizQuestion, letter: string) =>
    setAnswers((prev) => (prev[q.id] ? prev : { ...prev, [q.id]: letter }));
  return (
    <QuizContext.Provider value={{ answers, choose, ids: Object.keys(correct), correct }}>
      {children}
    </QuizContext.Provider>
  );
}

function QuizCard({ q, n }: { q: QuizQuestion; n: number }) {
  const ctx = useContext(QuizContext)!;
  const [hint, setHint] = useState(false);
  const chosen = ctx.answers[q.id];
  const answered = chosen !== undefined;
  const right = chosen === q.correctAnswer;

  return (
    <div className="not-prose my-6 rounded-3xl border border-gray-200 bg-white p-5 sm:p-6 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12px] font-extrabold uppercase tracking-widest text-emerald-600">Question {n}</span>
        {q.category && (
          <span className="px-2.5 py-1 rounded-full bg-gray-100 text-[11.5px] font-semibold text-gray-500">{q.category}</span>
        )}
      </div>
      <p className="mt-3 text-[18px] font-bold text-gray-900 leading-snug">{q.question}</p>
      <div className="mt-4 flex flex-col gap-2.5">
        {q.options.map((o) => {
          const isCorrect = o.letter === q.correctAnswer;
          const isChosen = o.letter === chosen;
          const style = !answered
            ? 'border-gray-200 hover:border-emerald-400 hover:bg-emerald-50/60'
            : isCorrect
              ? 'border-emerald-500 bg-emerald-50'
              : isChosen
                ? 'border-red-400 bg-red-50'
                : 'border-gray-100 bg-gray-50 opacity-70';
          return (
            <button
              key={o.letter}
              type="button"
              disabled={answered}
              onClick={() => ctx.choose(q, o.letter)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border-[1.5px] text-left transition-colors ${style}`}
            >
              <span
                className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-extrabold border-2 ${
                  answered && isCorrect
                    ? 'bg-emerald-500 border-emerald-500 text-white'
                    : answered && isChosen
                      ? 'bg-red-500 border-red-500 text-white'
                      : 'border-gray-300 text-gray-600'
                }`}
              >
                {o.letter}
              </span>
              <span className="flex-1 text-[15.5px] text-gray-800">{o.text}</span>
              {answered && isCorrect && <Check size={18} className="text-emerald-600 shrink-0" />}
              {answered && isChosen && !isCorrect && <X size={18} className="text-red-500 shrink-0" />}
            </button>
          );
        })}
      </div>
      {!answered && q.hint && (
        <button
          type="button"
          onClick={() => setHint((h) => !h)}
          className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-amber-700"
        >
          <Lightbulb size={15} /> {hint ? 'Hide hint' : 'Need a hint?'}
        </button>
      )}
      {!answered && hint && q.hint && (
        <p className="mt-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[14.5px] text-amber-900">{q.hint}</p>
      )}
      {answered && (
        <div className={`mt-4 rounded-2xl px-4 py-3.5 ${right ? 'bg-emerald-50' : 'bg-sky-50'}`}>
          <p className={`text-[14px] font-extrabold ${right ? 'text-emerald-700' : 'text-sky-800'}`}>
            {right ? 'Correct!' : `Not quite. The answer is ${q.correctAnswer}.`}
          </p>
          <p className="mt-1 text-[15px] text-gray-700 leading-relaxed">{q.explanation}</p>
        </div>
      )}
    </div>
  );
}

function ScoreCard({ slug }: { slug: string }) {
  const { answers, ids, correct } = useContext(QuizContext)!;
  const total = ids.length;
  const done = ids.filter((id) => answers[id]).length;
  const score = ids.filter((id) => answers[id] === correct[id]).length;
  const pct = total ? score / total : 0;

  return (
    <div className="not-prose my-8 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white">
      <p className="text-[12px] font-extrabold uppercase tracking-widest text-emerald-300">Your score</p>
      <p className="mt-2 text-[34px] font-black tabular-nums">
        {done === total ? `${score} / ${total}` : `${score} / ${done} so far`}
      </p>
      <p className="mt-1 text-[15px] text-slate-300">
        {done < total
          ? `${total - done} question${total - done === 1 ? '' : 's'} left. Answer them all to see your result.`
          : pct >= 0.9
            ? 'Excellent. Now test yourself under real timing with a full-length mock exam.'
            : pct >= 0.6
              ? 'Solid base. Drill the topics you missed by category, then try a timed mock.'
              : 'Good start. Work through the explanations, then practice one topic at a time.'}
      </p>
      <Link
        href={`/prep?utm_source=blog&utm_medium=quiz&utm_campaign=${slug}`}
        className="mt-5 inline-flex items-center gap-1.5 px-5 py-3 rounded-2xl bg-emerald-400 font-bold text-gray-900 hover:bg-emerald-300"
      >
        Practice more in Registry Prep <ArrowRight size={16} />
      </Link>
      <p className="mt-3 text-[13px] text-slate-400">Free Quick 10 every day · iPhone and Android</p>
    </div>
  );
}

/** One run of questions; `showScore` adds the score card after the post's last block. */
export function QuizBlock({
  questions, start, showScore, slug,
}: { questions: QuizQuestion[]; start: number; showScore: boolean; slug: string }) {
  return (
    <div>
      {questions.map((q, i) => <QuizCard key={q.id} q={q} n={start + i + 1} />)}
      {showScore && <ScoreCard slug={slug} />}
    </div>
  );
}
