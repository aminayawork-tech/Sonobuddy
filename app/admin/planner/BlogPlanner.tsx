'use client';

/**
 * Blog planning: a week-by-week plan against a posts-per-week target, an
 * ideas backlog, and a draft editor. Articles already in content/blog
 * (including future-dated ones, which publish themselves) appear alongside.
 * Publishing a draft still goes through the codebase: "Copy brief" hands it
 * to Claude, "Download .md" gives the file.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Loader2, Plus, Trash2, X } from 'lucide-react';
import type { BlogApp, BlogPlan, BlogStatus, PublishedPost } from '@/lib/social/blog';

const TZ = 'America/New_York';
const APP_LABEL: Record<BlogApp, { name: string; chip: string }> = {
  reference: { name: 'SonoBuddy', chip: 'bg-sky-50 text-sky-700' },
  prep: { name: 'Registry Prep', chip: 'bg-emerald-50 text-emerald-700' },
  ai: { name: 'SonoBuddy AI', chip: 'bg-violet-50 text-violet-700' },
};
const STATUS: Record<BlogStatus, { label: string; chip: string }> = {
  idea: { label: 'Idea', chip: 'bg-slate-100 text-slate-600' },
  drafting: { label: 'Drafting', chip: 'bg-amber-50 text-amber-700' },
  ready: { label: 'Ready to publish', chip: 'bg-sky-50 text-sky-700' },
  published: { label: 'Published', chip: 'bg-emerald-50 text-emerald-700' },
};
const TARGET_KEY = 'sb_blog_target';

/** Today in Eastern time as YYYY-MM-DD. */
const todayET = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
const addDays = (ymd: string, n: number) => {
  const [y, m, d] = ymd.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
};
const weekStart = (ymd: string) => { const [y, m, d] = ymd.split('-').map(Number); const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; return addDays(ymd, -dow); };
const fmtDay = (ymd: string, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString('en-US', { timeZone: 'UTC', ...opts });
};
const dayLabel = (ymd: string) => `${fmtDay(ymd, { weekday: 'short' })} ${Number(ymd.slice(8))}`;
const words = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);

export default function BlogPlanner({ token, published }: { token: string; published: PublishedPost[] }) {
  const [plans, setPlans] = useState<BlogPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<BlogPlan | null>(null);
  const [target, setTarget] = useState(2);
  useEffect(() => { try { const t = Number(localStorage.getItem(TARGET_KEY)); if (t >= 1 && t <= 7) setTarget(t); } catch { /* ignore */ } }, []);

  const api = useCallback(async (init?: RequestInit, qs = '') => {
    const res = await fetch(`/api/social/blog/${qs}`, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, ...(init?.body ? { 'Content-Type': 'application/json' } : {}) },
      referrerPolicy: 'no-referrer',
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
    return body;
  }, [token]);

  useEffect(() => {
    api().then((b) => setPlans(b.plans)).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [api]);

  const save = async (p: BlogPlan) => {
    const { plan } = await api({ method: 'POST', body: JSON.stringify({ plan: p }) });
    setPlans((all) => [...all.filter((x) => x.id !== plan.id), plan]);
    return plan as BlogPlan;
  };
  const remove = async (p: BlogPlan) => {
    if (!confirm('Delete this blog plan?')) return;
    await api({ method: 'DELETE' }, `?id=${encodeURIComponent(p.id)}`);
    setPlans((all) => all.filter((x) => x.id !== p.id));
    setEditing(null);
  };
  const blank = (publishDate: string | null = null): BlogPlan => {
    const now = new Date().toISOString();
    return { id: '', title: '', keyword: '', app: 'reference', status: 'idea', publishDate, draft: '', notes: '', createdAt: now, updatedAt: now };
  };

  const today = todayET();
  const thisWeek = weekStart(today);
  const weeks = useMemo(() => Array.from({ length: 8 }, (_, i) => addDays(thisWeek, i * 7)), [thisWeek]);
  const inWeek = (ymd: string, w: string) => ymd >= w && ymd < addDays(w, 7);
  const onSite = published.filter((p) => p.date >= addDays(thisWeek, -7));
  const scheduledOnSite = published.filter((p) => p.date > today).length;
  const ideas = plans.filter((p) => !p.publishDate && p.status !== 'published');
  const recent = published.filter((p) => p.date <= today).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="mr-auto">
            <h2 className="font-bold text-slate-900">Blog plan</h2>
            <p className="text-sm text-slate-500">Plan articles week by week. Future-dated articles already on the site publish themselves on their day.</p>
          </div>
          <span className="text-sm text-slate-600">Posts per week</span>
          {[1, 2, 3, 5].map((n) => (
            <button key={n} onClick={() => { setTarget(n); try { localStorage.setItem(TARGET_KEY, String(n)); } catch { /* ignore */ } }}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold border ${target === n ? 'bg-slate-900 border-slate-900 text-white' : 'border-slate-200 text-slate-600'}`}>{n}</button>
          ))}
          <button onClick={() => setEditing(blank())} className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 text-white text-sm font-semibold px-4 py-2">
            <Plus size={15} /> New blog idea
          </button>
        </div>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[['On the site', published.filter((p) => p.date <= today).length], ['Scheduled on the site', scheduledOnSite],
            ['Planned with a date', plans.filter((p) => p.publishDate && p.status !== 'published').length], ['Ideas', ideas.length]].map(([l, v]) => (
            <div key={l} className="rounded-xl bg-slate-50 px-3 py-2"><p className="text-[11px] text-slate-500">{l}</p><p className="text-xl font-black tabular-nums text-slate-900">{v}</p></div>
          ))}
        </div>
      </section>

      {error && <p className="rounded-xl bg-red-50 text-red-700 text-sm px-4 py-3">{error}</p>}
      {loading && <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Loading blog plans…</p>}

      <section className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-4">
        <h2 className="font-bold text-slate-900 px-1 mb-3">Next 8 weeks</h2>
        <ol className="space-y-2">
          {weeks.map((w) => {
            const site = onSite.filter((p) => inWeek(p.date, w));
            const planned = plans.filter((p) => p.publishDate && inWeek(p.publishDate, w));
            const count = site.length + planned.filter((p) => p.status !== 'published').length;
            const met = count >= target;
            return (
              <li key={w} className={`rounded-xl border p-3 ${w === thisWeek ? 'border-sky-300 bg-sky-50/30' : 'border-slate-100'}`}>
                <div className="flex items-center gap-2 mb-2">
                  <p className="font-semibold text-slate-800 text-sm">Week of {fmtDay(w)}{w === thisWeek ? ' · this week' : ''}</p>
                  <span className={`ml-auto inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold ${met ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                    {met && <Check size={12} />}{count} / {target}
                  </span>
                  <button onClick={() => setEditing(blank(addDays(w, 1)))} className="rounded-full border border-slate-200 px-2.5 py-1 text-[12px] font-semibold text-slate-600 hover:bg-slate-50">+ Add</button>
                </div>
                {site.length + planned.length === 0 ? <p className="text-[13px] text-slate-400">Nothing yet.</p> : (
                  <ul className="space-y-1.5">
                    {site.sort((a, b) => a.date.localeCompare(b.date)).map((p) => (
                      <li key={p.slug} className="flex items-center gap-2 text-sm">
                        <span className="w-16 shrink-0 text-[12px] text-slate-500 tabular-nums">{dayLabel(p.date)}</span>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${p.date > today ? 'bg-violet-50 text-violet-700' : 'bg-emerald-50 text-emerald-700'}`}>{p.date > today ? 'Scheduled' : 'Live'}</span>
                        <a href={`/blog/${p.slug}/`} target="_blank" rel="noopener noreferrer" className="truncate text-slate-800 hover:underline">{p.title}</a>
                        <ExternalLink size={12} className="shrink-0 text-slate-300" />
                      </li>
                    ))}
                    {planned.sort((a, b) => a.publishDate!.localeCompare(b.publishDate!)).map((p) => (
                      <li key={p.id}>
                        <button onClick={() => setEditing(p)} className="w-full flex items-center gap-2 text-sm text-left rounded-lg hover:bg-slate-50">
                          <span className="w-16 shrink-0 text-[12px] text-slate-500 tabular-nums">{dayLabel(p.publishDate!)}</span>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS[p.status].chip}`}>{STATUS[p.status].label}</span>
                          <span className="truncate text-slate-800">{p.title}</span>
                          <span className={`ml-auto shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${APP_LABEL[p.app].chip}`}>{APP_LABEL[p.app].name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <div className="grid lg:grid-cols-2 gap-4">
        <section className="bg-white rounded-2xl border border-slate-200 p-4">
          <h2 className="font-bold text-slate-900 mb-3">Ideas <span className="text-slate-400 font-normal text-sm">no date yet</span></h2>
          {ideas.length === 0 ? <p className="text-sm text-slate-500">No ideas saved. Use “New blog idea”.</p> : (
            <ul className="space-y-1.5">
              {ideas.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map((p) => (
                <li key={p.id}>
                  <button onClick={() => setEditing(p)} className="w-full text-left rounded-xl border border-slate-100 px-3 py-2 hover:bg-slate-50">
                    <span className="block text-sm font-semibold text-slate-800">{p.title}</span>
                    <span className="mt-1 flex flex-wrap gap-1.5 items-center">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${APP_LABEL[p.app].chip}`}>{APP_LABEL[p.app].name}</span>
                      {p.keyword && <span className="text-[12px] text-slate-500">“{p.keyword}”</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="bg-white rounded-2xl border border-slate-200 p-4">
          <h2 className="font-bold text-slate-900 mb-3">Recently published</h2>
          <ul className="space-y-1.5">
            {recent.map((p) => (
              <li key={p.slug} className="flex items-center gap-2 text-sm">
                <span className="w-14 shrink-0 text-[12px] text-slate-500 tabular-nums">{fmtDay(p.date)}</span>
                <a href={`/blog/${p.slug}/`} target="_blank" rel="noopener noreferrer" className="truncate text-slate-800 hover:underline">{p.title}</a>
                <span className={`ml-auto shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${APP_LABEL[p.app].chip}`}>{APP_LABEL[p.app].name}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {editing && (
        <BlogEditor key={editing.id || 'new'} plan={editing} onClose={() => setEditing(null)}
          onSave={async (p) => { try { await save(p); setEditing(null); } catch (e) { alert(e instanceof Error ? e.message : 'Save failed'); } }}
          onDelete={remove} />
      )}
    </div>
  );
}

function brief(p: BlogPlan) {
  return [
    `Write and publish a SonoBuddy blog post.`,
    `Title: ${p.title}`,
    p.keyword && `Target search phrase: ${p.keyword}`,
    `Promotes: ${APP_LABEL[p.app].name}`,
    p.publishDate && `Publish date: ${p.publishDate}`,
    p.notes && `Notes: ${p.notes}`,
    p.draft && `\nOutline / draft:\n${p.draft}`,
  ].filter(Boolean).join('\n');
}

function markdownFile(p: BlogPlan) {
  const tags = p.app === 'prep' ? ['registry prep', 'ARDMS'] : p.app === 'ai' ? ['scanning skills'] : ['sonography'];
  return `---\ntitle: ${JSON.stringify(p.title)}\ndate: ${JSON.stringify(p.publishDate ?? todayET())}\nexcerpt: ""\nauthor: "SonoBuddy Team"\ntags: ${JSON.stringify(tags)}\n${p.keyword ? `keyword: ${JSON.stringify(p.keyword)}\n` : ''}---\n\n${p.draft}\n`;
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70) || 'post';

function BlogEditor({ plan, onClose, onSave, onDelete }: { plan: BlogPlan; onClose: () => void; onSave: (p: BlogPlan) => void; onDelete: (p: BlogPlan) => void }) {
  const [d, setD] = useState(plan);
  const [copied, setCopied] = useState(false);
  const set = (patch: Partial<BlogPlan>) => setD((x) => ({ ...x, ...patch }));
  const field = 'mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm';
  const label = 'text-[11px] font-semibold uppercase tracking-wide text-slate-500';

  return (
    <div className="fixed inset-0 z-40 bg-slate-900/40 flex justify-end" onClick={onClose}>
      <div className="w-full max-w-2xl h-full bg-white overflow-y-auto" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Edit blog plan">
        <div className="sticky top-0 bg-white border-b border-slate-100 px-5 h-14 flex items-center gap-3 z-10">
          <p className="font-bold text-slate-900 mr-auto truncate">{plan.id ? d.title || 'Blog plan' : 'New blog idea'}</p>
          <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-slate-100"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <label className="block"><span className={label}>Title</span>
            <input value={d.title} onChange={(e) => set({ title: e.target.value })} className={field} placeholder="e.g. How to Measure the CBD (With Normal Values)" />
          </label>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block"><span className={label}>Target search phrase</span>
              <input value={d.keyword} onChange={(e) => set({ keyword: e.target.value })} className={field} placeholder="e.g. normal CBD size" />
            </label>
            <label className="block"><span className={label}>Promotes</span>
              <select value={d.app} onChange={(e) => set({ app: e.target.value as BlogApp })} className={field}>
                {(Object.keys(APP_LABEL) as BlogApp[]).map((a) => <option key={a} value={a}>{APP_LABEL[a].name}</option>)}
              </select>
            </label>
            <label className="block"><span className={label}>Publish date</span>
              <input type="date" value={d.publishDate ?? ''} onChange={(e) => set({ publishDate: e.target.value || null })} className={field} />
            </label>
            <label className="block"><span className={label}>Status</span>
              <select value={d.status} onChange={(e) => set({ status: e.target.value as BlogStatus })} className={field}>
                {(Object.keys(STATUS) as BlogStatus[]).map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
              </select>
            </label>
          </div>
          <label className="block"><span className={`${label} flex justify-between`}>Outline or draft (Markdown) <span className="normal-case font-normal tabular-nums">{words(d.draft).toLocaleString()} words</span></span>
            <textarea value={d.draft} onChange={(e) => set({ draft: e.target.value })} rows={14} className={`${field} font-mono text-[13px] leading-relaxed`}
              placeholder={'## Why it matters\n\n## How to measure it\n\n## Normal values\n\n## Common mistakes'} />
          </label>
          <label className="block"><span className={label}>Notes (only you see these)</span>
            <textarea value={d.notes} onChange={(e) => set({ notes: e.target.value })} rows={3} className={field} placeholder="Sources to cite, a TikTok to pair it with…" />
          </label>

          <div className="rounded-xl bg-slate-50 p-3 text-[13px] text-slate-600">
            When it’s ready, tap <b>Copy brief for Claude</b> and paste it into a chat with Claude to have it written up, checked and published on the date. Or download the Markdown file.
          </div>

          <div className="flex flex-wrap gap-2">
            <button onClick={() => onSave(d)} className="rounded-full bg-slate-900 text-white text-sm font-semibold px-4 py-2">Save</button>
            <button onClick={async () => { try { await navigator.clipboard.writeText(brief(d)); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ } }}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 text-sm font-semibold px-4 py-2 hover:bg-slate-50">
              {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? 'Copied' : 'Copy brief for Claude'}
            </button>
            <button onClick={() => {
              const blob = new Blob([markdownFile(d)], { type: 'text/markdown' });
              const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${slugify(d.title)}.md`; a.click(); URL.revokeObjectURL(a.href);
            }} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 text-sm font-semibold px-4 py-2 hover:bg-slate-50">
              <Download size={15} /> Download .md
            </button>
            {plan.id && (
              <button onClick={() => onDelete(plan)} className="ml-auto inline-flex items-center gap-1.5 rounded-full text-red-600 text-sm font-semibold px-3 py-2 hover:bg-red-50">
                <Trash2 size={15} /> Delete
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
