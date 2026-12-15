import fs from 'fs';
import path from 'path';

/**
 * Interactive practice questions inside blog posts.
 *
 * A post embeds questions with a fenced block naming the registry and the
 * question IDs, one per line:
 *
 *   ```quiz abdomen
 *   ab-m1-001
 *   ab-m1-015
 *   ```
 *
 * The questions live in content/blog-quiz/questions.json, which holds only the
 * questions used by posts (copied from the Registry Prep question bank), not
 * the whole bank. Rendering happens at build time, so the question text is in
 * the page HTML for search engines.
 */
export interface QuizQuestion {
  id: string;
  question: string;
  options: { letter: string; text: string }[];
  correctAnswer: string;
  explanation: string;
  hint?: string;
  category?: string;
}

export type BlogSegment =
  | { type: 'markdown'; markdown: string }
  | { type: 'quiz'; questions: QuizQuestion[]; start: number };

const QUIZ_FILE = path.join(process.cwd(), 'content/blog-quiz/questions.json');
let bank: Record<string, QuizQuestion> | null = null;

function questionBank(): Record<string, QuizQuestion> {
  if (!bank) bank = fs.existsSync(QUIZ_FILE) ? JSON.parse(fs.readFileSync(QUIZ_FILE, 'utf8')) : {};
  return bank!;
}

const QUIZ_BLOCK = /```quiz\s+[a-z-]+\n([\s\S]*?)```/g;

/**
 * Splits post markdown into text and quiz segments. `start` numbers questions
 * across the whole post, so pass the running count when splitting a post in
 * several pieces.
 */
export function splitQuiz(markdown: string, slug: string, start = 0): BlogSegment[] {
  const out: BlogSegment[] = [];
  let last = 0;
  let n = start;
  for (const m of Array.from(markdown.matchAll(QUIZ_BLOCK))) {
    if (m.index! > last) out.push({ type: 'markdown', markdown: markdown.slice(last, m.index) });
    const questions = m[1].split('\n').map((l) => l.trim()).filter(Boolean).map((id) => {
      const q = questionBank()[id];
      if (!q) throw new Error(`blog/${slug}: quiz question ${id} not found in content/blog-quiz/questions.json`);
      return q;
    });
    out.push({ type: 'quiz', questions, start: n });
    n += questions.length;
    last = m.index! + m[0].length;
  }
  if (last < markdown.length) out.push({ type: 'markdown', markdown: markdown.slice(last) });
  return out;
}

/** Every quiz question ID in a post, in order. */
export function quizIds(markdown: string): string[] {
  return Array.from(markdown.matchAll(QUIZ_BLOCK)).flatMap((m) => m[1].split('\n').map((l) => l.trim()).filter(Boolean));
}
