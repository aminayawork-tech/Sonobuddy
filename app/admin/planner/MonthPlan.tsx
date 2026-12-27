'use client';

/**
 * "January plan": a Notes card every day for Instagram plus a few videos a
 * week, at the busiest hours in the app data. Shows the whole plan first and
 * only changes the calendar on "Put it on my calendar". TikTok is uploaded by
 * hand, so TikTokList keeps the list of videos still to upload.
 */
import { useMemo, useState } from 'react';
import { CalendarDays, Check, ChevronDown, Copy, Download, Loader2, Music2, Undo2 } from 'lucide-react';
import type { BufferChannel, PlannedMedia, PlannedPost } from '@/lib/social/types';
import { APPS } from '@/lib/social/strategy';
import { limitHashtags } from '@/lib/social/hashtags';
import { buildMonthPlan, planChannels, PLAN_END, tiktokTodo, undoPosted } from '@/lib/social/monthPlan';

const TZ = 'America/New_York';
const dayOf = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ });
const dayLabel = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });
const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
/** The plan's dates are all in Eastern standard time (UTC-5). */
const dueAt = (day: string, hour: number) => new Date(`${day}T${String(hour).padStart(2, '0')}:00:00-05:00`).toISOString();

export function MonthPlan({ posts, hours, channels, defaultChannels, disabled, savePost, removePost, flash }: {
  posts: PlannedPost[]; hours: Record<string, number>; channels: BufferChannel[]; defaultChannels: string[]; disabled: boolean;
  savePost: (p: PlannedPost) => Promise<PlannedPost>; removePost: (id: string) => Promise<void>; flash: (m: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [perWeek, setPerWeek] = useState(3);
  const [saving, setSaving] = useState<string | null>(null);
  const today = dayOf(new Date().toISOString());
  const plan = useMemo(() => buildMonthPlan({ posts, hours, today, perWeek, dayOf }), [posts, hours, today, perWeek]);
  const to = planChannels(channels, defaultChannels);
  if (today >= PLAN_END || !posts.length) return null;

  // Marked by hand in the last two weeks, newest first, so a wrong tap can be taken back.
  const marked = posts
    .filter((p) => p.status === 'posted' && p.postedManually && Date.now() - Date.parse(p.postedManually) < 14 * 86400000)
    .sort((a, b) => b.postedManually!.localeCompare(a.postedManually!));
  const notes = plan.items.filter((i) => i.kind === 'note').length;
  const videos = plan.items.length - notes;
  const names = (ids: string[]) => Array.from(new Set(channels.filter((c) => ids.includes(c.id)).map((c) => ({ instagram: 'Instagram', youtube: 'YouTube' }[c.service] ?? c.service)))).join(' + ');
  const weeks: { label: string; items: typeof plan.items }[] = [];
  for (const i of plan.items) {
    const t = Date.parse(`${i.day}T12:00:00Z`);
    const monday = new Date(t - ((new Date(t).getUTCDay() + 6) % 7) * 86400000).toISOString().slice(0, 10);
    const label = `Week of ${dayLabel(monday).replace(/^\w+, /, '')}`;
    const last = weeks[weeks.length - 1];
    if (last?.label === label) last.items.push(i); else weeks.push({ label, items: [i] });
  }

  const apply = async () => {
    if (plan.moved.length && !confirm(`${plan.moved.length} other unsent post${plan.moved.length === 1 ? '' : 's'} in these weeks will leave the calendar. They stay in All posts. Continue?`)) return;
    const jobs: (() => Promise<unknown>)[] = [
      ...plan.moved.map((p) => () => (p.id.startsWith('brief-') && !p.media.length ? removePost(p.id) : savePost({ ...p, dueAt: null, status: 'idea' }))),
      ...plan.items.map((i) => () => savePost({ ...i.post, dueAt: dueAt(i.day, i.hour), status: 'ready', channels: i.kind === 'note' ? to.note : to.video })),
    ];
    let done = 0;
    setSaving(`0 of ${jobs.length}`);
    try {
      const run = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) { await j(); done++; setSaving(`${done} of ${done + jobs.length}`); } };
      await Promise.all([run(), run(), run()]);
      setOpen(false);
      flash(`January is on your calendar: ${notes} notes and ${videos} videos. Next, send the first 7 days to Buffer.`);
    } catch (e) {
      flash(`${e instanceof Error ? e.message : 'Saving failed'}. Press the button again to finish.`);
    } finally {
      setSaving(null);
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="w-full flex items-center gap-2 text-left">
        <CalendarDays size={16} className="text-sky-500" />
        <h2 className="font-bold text-slate-900">January plan</h2>
        <span className="text-sm text-slate-500 hidden sm:inline">{notes} notes and {videos} videos</span>
        <span className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-sky-600">{open ? 'Close' : 'See the plan'} <ChevronDown size={16} className={open ? 'rotate-180' : ''} /></span>
      </button>
      {open && (
        <div className="mt-3">
          <p className="text-sm text-slate-600">
            A note every day on Instagram, plus videos on {names(to.video) || 'Instagram'}. Nothing goes to TikTok from here: videos to upload yourself show up in a list below.{' '}
            {plan.fromData ? 'Times are when people use the apps most on each weekday (Eastern).' : 'There isn’t enough activity data yet, so times are 7 PM for notes and noon for videos (Eastern).'}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm text-slate-600">Videos per week</span>
            {[3, 5, 7].map((n) => (
              <button key={n} onClick={() => setPerWeek(n)} aria-pressed={perWeek === n} className={`rounded-full px-3 py-1.5 text-sm font-semibold border ${perWeek === n ? 'bg-slate-900 border-slate-900 text-white' : 'border-slate-200 text-slate-600'}`}>{n}</button>
            ))}
            <button onClick={apply} disabled={disabled || !!saving || !plan.items.length || !to.note.length}
              className="sm:ml-auto inline-flex items-center gap-1.5 rounded-full bg-sky-500 text-white text-sm font-semibold px-4 py-2 disabled:opacity-50">
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} {saving ? `Saving ${saving}` : 'Put it on my calendar'}
            </button>
          </div>
          {!to.note.length && <p className="mt-2 text-[13px] text-amber-700">Connect Instagram in Buffer first, then reload this page.</p>}
          {plan.moved.length > 0 && <p className="mt-2 text-[13px] text-slate-500">{plan.moved.length} other unsent post{plan.moved.length === 1 ? '' : 's'} in these weeks will go back to All posts. Anything already in Buffer stays.</p>}
          {marked.length > 0 && (
            <div className="mt-4 rounded-xl bg-slate-50 px-3 py-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Marked as posted by you</p>
              <ul>
                {marked.map((p) => (
                  <li key={p.id} className="flex items-center gap-2.5 py-1.5">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold text-slate-800 truncate">{p.title.replace(' (new music)', '')}</span>
                      <span className="block text-[12px] text-slate-500">Marked {new Date(p.postedManually!).toLocaleString('en-US', { timeZone: TZ, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} ET</span>
                    </span>
                    <button disabled={!!saving} onClick={() => savePost(undoPosted(p)).then(() => flash('Undone. It’s not posted anymore.'), (e) => flash(e instanceof Error ? e.message : 'Could not save'))}
                      className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 text-[13px] font-semibold px-3 py-1.5"><Undo2 size={14} /> Undo</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-4">
            {weeks.map((w) => (
              <div key={w.label} className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">{w.label}</p>
                <ul>
                  {w.items.map((i) => (
                    <li key={i.post.id} className="flex items-center gap-2.5 py-1.5 border-b border-slate-100">
                      {i.kind === 'note'
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={i.post.media[0]?.url} alt="" loading="lazy" className="w-8 h-10 rounded object-cover border border-slate-200 shrink-0" />
                        : <span className="w-8 h-10 rounded bg-slate-900 text-white text-[10px] font-semibold flex items-center justify-center shrink-0">Video</span>}
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-[12px] text-slate-500 tabular-nums"><span className={`w-1.5 h-1.5 rounded-full ${APPS[i.post.app ?? 'reference'].dot}`} />{dayLabel(i.day)}, {hourLabel(i.hour)}</span>
                        <span className="block text-[13px] font-semibold text-slate-800 truncate">{i.post.title.replace(' (new music)', '')}</span>
                      </span>
                      {i.kind === 'video' && (
                        <button disabled={!!saving} onClick={() => savePost({ ...i.post, status: 'posted', postedManually: new Date().toISOString() }).then(() => flash('Marked as posted. To undo, use the list at the top of the plan.'), (e) => flash(e instanceof Error ? e.message : 'Could not save'))}
                          className="shrink-0 text-[12px] font-semibold text-slate-500 hover:text-slate-900 underline">Already posted</button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function TikTokList({ posts, channels, savePost, flash, download, fileName }: {
  posts: PlannedPost[]; channels: BufferChannel[]; savePost: (p: PlannedPost) => Promise<PlannedPost>; flash: (m: string) => void;
  download: (m: PlannedMedia, name: string) => Promise<void>; fileName: (p: PlannedPost, m: PlannedMedia, i: number) => string;
}) {
  const todo = tiktokTodo(posts, channels, dayOf(new Date().toISOString()), dayOf);
  if (!todo.length) return null;
  const btn = 'inline-flex items-center gap-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[13px] font-semibold px-3 py-1.5';
  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="flex items-center gap-2"><Music2 size={16} className="text-sky-500" /><h2 className="font-bold text-slate-900">Upload to TikTok yourself</h2></div>
      <ul className="mt-2">
        {todo.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-2 py-2.5 border-t border-slate-100 first:border-t-0">
            <span className="mr-auto min-w-0">
              <span className="block text-[12px] text-slate-500">{new Date(p.dueAt!).toLocaleString('en-US', { timeZone: TZ, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric' })} ET</span>
              <span className="block text-sm font-semibold text-slate-800">{p.title.replace(' (new music)', '')}</span>
            </span>
            <button className={btn} onClick={() => void download(p.media[0], fileName(p, p.media[0], 0))}><Download size={14} /> Download</button>
            <button className={btn} onClick={() => navigator.clipboard.writeText(limitHashtags(p.caption)).then(() => flash('Caption copied for TikTok'), () => flash('Couldn’t copy. Open the post to copy its caption.'))}><Copy size={14} /> Copy caption</button>
            <button className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 text-white text-[13px] font-semibold px-3 py-1.5"
              onClick={() => savePost({ ...p, tiktokPosted: new Date().toISOString() }).then(() => flash('Marked as on TikTok'), (e) => flash(e instanceof Error ? e.message : 'Could not save'))}><Check size={14} /> Done</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
