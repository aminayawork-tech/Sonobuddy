'use client';

/**
 * Edit a published article from the planner: title, description and body,
 * with buttons to add links (to any URL or another article) and images
 * (uploaded to Blob storage). Saving commits the Markdown file to the repo;
 * Vercel redeploys and the change is live in about two minutes.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { upload, uploadPresigned } from '@vercel/blob/client';
import clsx from 'clsx';
import { Bold, ExternalLink, Heading2, ImagePlus, Link2, List, Loader2, Pencil, X } from 'lucide-react';
import type { PublishedPost } from '@/lib/social/blog';

/** Split "---\nfront matter\n---\nbody" without a YAML library (the server validates on save). */
function split(md: string): { front: string; body: string } {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  return m ? { front: m[1], body: m[2] } : { front: '', body: md };
}
const getField = (front: string, key: string) => {
  const m = front.match(new RegExp(`^${key}:\\s*(.*)$`, 'm'));
  if (!m) return null;
  const v = m[1].trim();
  try { return v.startsWith('"') ? (JSON.parse(v) as string) : v.replace(/^'(.*)'$/, '$1'); } catch { return v; }
};
const setField = (front: string, key: string, value: string) =>
  front.replace(new RegExp(`^${key}:.*$`, 'm'), `${key}: ${JSON.stringify(value)}`);

export default function ArticleEditor({ token, post, published, onClose }: {
  token: string;
  post: PublishedPost;
  published: PublishedPost[];
  onClose: () => void;
}) {
  const [state, setState] = useState<'loading' | 'setup' | 'ready' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [sha, setSha] = useState('');
  const [front, setFront] = useState('');
  const [body, setBody] = useState('');
  const [original, setOriginal] = useState('');
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  // Opens read-only; nothing can change until you press Edit.
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState<null | 'save' | 'image'>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const area = useRef<HTMLTextAreaElement | null>(null);
  const file = useRef<HTMLInputElement | null>(null);

  const auth = { Authorization: `Bearer ${token}` };
  useEffect(() => {
    fetch(`/api/social/articles/?slug=${encodeURIComponent(post.slug)}`, { headers: auth, referrerPolicy: 'no-referrer' })
      .then(async (r) => {
        const b = await r.json().catch(() => ({}));
        if (!r.ok) { setState('error'); setMessage(b.error || `Couldn’t open it (${r.status})`); return; }
        if (!b.configured) { setState('setup'); return; }
        const s = split(b.content);
        setFront(s.front); setBody(s.body); setSha(b.sha); setOriginal(b.content); setState('ready');
      })
      .catch(() => { setState('error'); setMessage('Couldn’t open the article.'); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post.slug]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  const markdown = `---\n${front}\n---\n${body}`;
  const dirty = state === 'ready' && markdown !== original;

  /** Insert text at the cursor (or wrap the selection). */
  const insert = (before: string, after = '', placeholder = '') => {
    const el = area.current;
    const start = el?.selectionStart ?? body.length, end = el?.selectionEnd ?? body.length;
    const sel = body.slice(start, end) || placeholder;
    const next = body.slice(0, start) + before + sel + after + body.slice(end);
    setBody(next);
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.selectionStart = start + before.length;
      el.selectionEnd = start + before.length + sel.length;
    });
  };
  const insertLine = (prefix: string) => {
    const el = area.current;
    const start = el?.selectionStart ?? body.length;
    const lineStart = body.lastIndexOf('\n', start - 1) + 1;
    setBody(body.slice(0, lineStart) + prefix + body.slice(lineStart));
  };

  const addImage = async (f: File) => {
    setBusy('image');
    try {
      const info = await fetch('/api/social/audio/', { headers: auth }).then((r) => r.json());
      if (!info.blob) throw new Error('File storage isn’t connected.');
      const safe = f.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-').slice(-60);
      const res = await (info.blobMode === 'oidc' ? uploadPresigned : upload)(`blog/${post.slug}/${Date.now().toString(36)}-${safe}`, f, {
        access: 'public', handleUploadUrl: '/api/social/upload/', clientPayload: token,
      });
      const alt = prompt('Describe the image in a few words (for Google and screen readers):', '') || 'Image';
      insert(`\n\n![${alt.replace(/[[\]]/g, '')}](${res.url})\n\n`);
    } catch (e) { alert(e instanceof Error ? e.message : 'Upload failed'); }
    finally { setBusy(null); if (file.current) file.current.value = ''; }
  };

  const save = async () => {
    const summary = prompt('What did you change? (short, for the history)', 'update links and images');
    if (summary === null) return;
    setBusy('save'); setSaved(null);
    try {
      const r = await fetch('/api/social/articles/', {
        method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, referrerPolicy: 'no-referrer',
        body: JSON.stringify({ slug: post.slug, content: markdown, sha, summary }),
      });
      const b = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(b.error || `Save failed (${r.status})`);
      setSha(b.sha); setOriginal(markdown);
      setSaved('Saved. The site updates in about 2 minutes.');
      setEditing(false);
    } catch (e) { alert(e instanceof Error ? e.message : 'Save failed'); }
    finally { setBusy(null); }
  };

  const close = () => { if (!dirty || confirm('Close without saving your changes?')) onClose(); };
  const startEdit = () => { setSaved(null); setTab('write'); setEditing(true); };
  const cancelEdit = () => {
    if (dirty && !confirm('Discard your changes?')) return;
    const s0 = split(original);
    setFront(s0.front); setBody(s0.body); setEditing(false);
  };
  const title = getField(front, 'title'), excerpt = getField(front, 'excerpt');

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex justify-end" role="dialog" aria-modal="true" aria-label={`Edit article: ${post.title}`}>
      <div className="w-full max-w-4xl h-full bg-white flex flex-col shadow-2xl">
        <div className="flex items-center gap-3 px-5 py-3 border-b border-slate-200">
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{editing ? 'Editing article' : 'Article'}</p>
            <p className="text-[15px] font-bold text-slate-900 truncate">{post.title}</p>
          </div>
          <a href={`/blog/${post.slug}/`} target="_blank" rel="noreferrer" className="text-[13px] font-semibold text-slate-600 inline-flex items-center gap-1 hover:text-slate-900">View live <ExternalLink size={13} /></a>
          <button onClick={close} aria-label="Close" className="p-2 rounded-full hover:bg-slate-100 text-slate-500"><X size={20} /></button>
        </div>

        {state === 'loading' && <p className="p-6 text-sm text-slate-500 flex items-center gap-2"><Loader2 size={15} className="animate-spin" />Opening the article…</p>}
        {state === 'error' && <p className="m-6 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{message}</p>}
        {state === 'setup' && (
          <div className="p-6 text-[14px] text-slate-700 space-y-3 max-w-2xl">
            <p className="font-semibold">To edit articles here, connect GitHub (one time):</p>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>On GitHub, open Settings → Developer settings → Personal access tokens → <b>Fine-grained tokens</b> → Generate new token.</li>
              <li>Repository access: <b>Only select repositories</b> → Sonobuddy. Permissions: <b>Contents: Read and write</b>.</li>
              <li>In Vercel → Settings → Environment Variables, add <code className="font-mono text-[13px]">GITHUB_CONTENT_TOKEN</code> (type Secret) with that token, then redeploy.</li>
            </ol>
          </div>
        )}

        {state === 'ready' && (
          <>
            {editing ? (<>
            <div className="px-5 pt-4 grid gap-3">
              {title !== null && (
                <label className="block"><span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Title</span>
                  <input value={title} onChange={(e) => setFront(setField(front, 'title', e.target.value))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-[15px] font-semibold" />
                </label>
              )}
              {excerpt !== null && (
                <label className="block"><span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Description (Google and the article list) · {excerpt.length} characters</span>
                  <textarea value={excerpt} rows={2} onChange={(e) => setFront(setField(front, 'excerpt', e.target.value))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                </label>
              )}
            </div>

            <div className="px-5 pt-3 flex flex-wrap items-center gap-1.5">
              <div className="flex rounded-full bg-slate-100 p-0.5 text-[13px] font-semibold mr-2">
                {(['write', 'preview'] as const).map((t) => (
                  <button key={t} onClick={() => setTab(t)} className={clsx('px-3 py-1 rounded-full capitalize', tab === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500')}>{t}</button>
                ))}
              </div>
              {tab === 'write' && (
                <>
                  <Tool label="Bold" onClick={() => insert('**', '**', 'bold text')}><Bold size={15} /></Tool>
                  <Tool label="Heading" onClick={() => insertLine('## ')}><Heading2 size={15} /></Tool>
                  <Tool label="Bullet list" onClick={() => insertLine('- ')}><List size={15} /></Tool>
                  <Tool label="Add a link" onClick={() => setLinkOpen(true)}><Link2 size={15} /><span className="text-[13px] font-semibold">Link</span></Tool>
                  <Tool label="Add an image" onClick={() => file.current?.click()} disabled={busy === 'image'}>
                    {busy === 'image' ? <Loader2 size={15} className="animate-spin" /> : <ImagePlus size={15} />}<span className="text-[13px] font-semibold">Image</span>
                  </Tool>
                  <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void addImage(f); }} />
                </>
              )}
            </div>
            </>) : (
              excerpt && <p className="px-5 pt-4 text-[13px] text-slate-500"><span className="font-semibold text-slate-600">Description:</span> {excerpt}</p>
            )}

            <div className="flex-1 min-h-0 px-5 py-3">
              {editing && tab === 'write' ? (
                <textarea ref={area} value={body} onChange={(e) => setBody(e.target.value)} spellCheck
                  className="w-full h-full rounded-xl border border-slate-200 px-4 py-3 font-mono text-[13px] leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-sky-200" />
              ) : (
                <div className="h-full overflow-y-auto rounded-xl border border-slate-200 px-6 py-5 text-[15px] leading-relaxed text-slate-800
                  [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mt-6 [&_h2]:mb-2 [&_h3]:font-bold [&_h3]:mt-4 [&_p]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6
                  [&_a]:text-sky-600 [&_a]:underline [&_img]:rounded-xl [&_img]:my-4 [&_img]:max-w-full [&_table]:text-sm [&_td]:border [&_td]:px-2 [&_th]:border [&_th]:px-2 [&_pre]:bg-slate-50 [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:text-xs">
                  <h1 className="text-2xl font-black mb-2">{title}</h1>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{body}</ReactMarkdown>
                </div>
              )}
            </div>

            <div className="border-t border-slate-200 px-5 py-3 flex items-center gap-3">
              {editing ? (
                <>
                  <p className="flex-1 text-[13px] text-slate-500">{dirty ? 'Unsaved changes.' : 'No changes yet.'}</p>
                  <button onClick={cancelEdit} className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button>
                  <button onClick={save} disabled={!dirty || busy !== null} className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 text-white px-5 py-2 text-sm font-semibold disabled:opacity-40">
                    {busy === 'save' && <Loader2 size={14} className="animate-spin" />} Save and publish
                  </button>
                </>
              ) : (
                <>
                  <p className="flex-1 text-[13px] text-slate-500">{saved ?? 'Read-only. Press Edit to make changes.'}</p>
                  <button onClick={close} className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Close</button>
                  <button onClick={startEdit} className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 text-white px-5 py-2 text-sm font-semibold">
                    <Pencil size={14} /> Edit
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
      {linkOpen && <LinkDialog published={published} current={post.slug} onClose={() => setLinkOpen(false)}
        onInsert={(text, url) => { setLinkOpen(false); insert(`[`, `](${url})`, text); }} />}
    </div>
  );
}

function Tool({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label}
      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-50">
      {children}
    </button>
  );
}

/** Link to any URL, or pick another article to link to. */
function LinkDialog({ published, current, onClose, onInsert }: {
  published: PublishedPost[]; current: string; onClose: () => void; onInsert: (text: string, url: string) => void;
}) {
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [q, setQ] = useState('');
  const matches = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return published.filter((p) => p.slug !== current && words.every((w) => p.title.toLowerCase().includes(w))).slice(0, 8);
  }, [q, published, current]);
  const ok = /^(https?:\/\/|\/|mailto:)/.test(url.trim());
  return (
    <div className="fixed inset-0 z-[60] bg-black/30 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-md bg-white rounded-2xl p-5 space-y-3 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <p className="font-bold text-slate-900">Add a link</p>
        <label className="block text-[12px] font-semibold text-slate-500">Link to one of your articles
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your articles, e.g. carotid" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal" />
        </label>
        {matches.length > 0 && (
          <ul className="max-h-48 overflow-y-auto rounded-xl border border-slate-100">
            {matches.map((p) => (
              <li key={p.slug}><button onClick={() => { setUrl(`/blog/${p.slug}/`); if (!text) setText(p.title); setQ(''); }} className="w-full text-left px-3 py-2 text-[13px] hover:bg-slate-50">{p.title}</button></li>
            ))}
          </ul>
        )}
        <label className="block text-[12px] font-semibold text-slate-500">Or paste a web address
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://… or /blog/…" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal" />
        </label>
        <label className="block text-[12px] font-semibold text-slate-500">Link text (leave empty to use the selected words)
          <input value={text} onChange={(e) => setText(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal" />
        </label>
        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button>
          <button disabled={!ok} onClick={() => onInsert(text.trim(), url.trim())} className="rounded-full bg-slate-900 text-white px-4 py-2 text-sm font-semibold disabled:opacity-40">Insert link</button>
        </div>
      </div>
    </div>
  );
}
