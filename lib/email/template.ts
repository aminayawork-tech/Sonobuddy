/**
 * The branded email layout for SonoBuddy Registry Prep, shared by the
 * dashboard's live preview and the sender, so what you preview is what goes out.
 *
 * The message is written in a small, safe subset of Markdown:
 *   blank line = new paragraph, **bold**, [link text](https://…),
 *   a line that is only [[Button text](https://…)] becomes a button,
 *   and {{name}} becomes the person's first name ("there" when unknown).
 */

export const BRAND = {
  name: 'SonoBuddy Registry Prep',
  from: 'SonoBuddy Registry Prep <hello@sonobuddy.com>',
  replyTo: 'hello@sonobuddy.com',
  /** Shown at the top of every email. Absolute URL, since email apps load it from the web. */
  logo: 'https://www.sonobuddy.com/images/sonobuddy-prep-icon.png',
  green: '#3ABC83',
  ink: '#0F172A',
  muted: '#64748B',
};

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Only http(s) and mailto links survive, so a typo can't become a script link. */
const safeUrl = (u: string) => (/^(https?:\/\/|mailto:)/i.test(u.trim()) ? u.trim() : '#');

export function firstName(name: string | null | undefined): string {
  const n = (name ?? '').trim().split(/\s+/)[0] ?? '';
  return n && n.length <= 30 ? n : 'there';
}

const fill = (s: string, name: string) => s.replace(/\{\{\s*name\s*\}\}/gi, name);

function inline(s: string): string {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${esc(safeUrl(u.replace(/&amp;/g, '&')))}" style="color:${BRAND.green};font-weight:600">${t}</a>`);
}

function blocksHtml(body: string): string {
  return body
    .replace(/\r/g, '')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => {
      const btn = /^\[\[([^\]]+)\]\(([^)\s]+)\)\]$/.exec(b);
      if (btn) {
        return `<p style="margin:24px 0"><a href="${esc(safeUrl(btn[2]))}" style="display:inline-block;background:${BRAND.green};color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:13px 24px;border-radius:999px">${esc(btn[1])}</a></p>`;
      }
      return `<p style="margin:0 0 16px">${inline(b).replace(/\n/g, '<br>')}</p>`;
    })
    .join('');
}

function blocksText(body: string): string {
  return body
    .replace(/\r/g, '')
    .replace(/^\[\[([^\]]+)\]\(([^)\s]+)\)\]$/gm, '$1: $2')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '$1 ($2)')
    .trim();
}

export interface RenderInput {
  subject: string;
  body: string;
  name?: string | null;
  /** Personal one-click unsubscribe link. */
  unsubscribeUrl: string;
  /** Business mailing address (required by CAN-SPAM for marketing email). */
  address: string;
}

/** The inbox preview line: the first real sentence of the message (not the greeting), as plain text. */
function preheader(body: string): string {
  const blocks = blocksText(body).split(/\n{2,}/).map((b) => b.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const first = blocks.find((b) => !/^(hi|hello|hey)\b.{0,40}[,!]?$/i.test(b)) ?? blocks[0] ?? '';
  return first.length > 140 ? `${first.slice(0, 137)}…` : first;
}

export function renderEmail({ subject, body, name, unsubscribeUrl, address }: RenderInput): { subject: string; html: string; text: string } {
  const n = firstName(name);
  const filled = fill(body, n);
  const subj = fill(subject, n);
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subj)}</title></head>
<body style="margin:0;padding:0;background:#F3F5F8">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;mso-hide:all">${esc(preheader(filled))}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3F5F8"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 6px 16px"><table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:10px;vertical-align:middle"><img src="${BRAND.logo}" width="40" height="40" alt="SonoBuddy Registry Prep" style="display:block;width:40px;height:40px;border-radius:10px;border:1px solid #E2E8F0;background:#ffffff"></td>
<td style="vertical-align:middle;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:19px;font-weight:800;letter-spacing:-0.3px;color:${BRAND.ink}">Sono<span style="color:${BRAND.green}">Buddy</span> <span style="font-weight:600;color:${BRAND.muted}">Registry Prep</span></td>
</tr></table></td></tr>
<tr><td style="background:#ffffff;border-radius:18px;border:1px solid #E2E8F0;padding:28px 26px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:${BRAND.ink}">${blocksHtml(filled)}</td></tr>
<tr><td style="padding:18px 8px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:${BRAND.muted}">
You're getting this because you have a ${esc(BRAND.name)} account. <a href="${esc(unsubscribeUrl)}" style="color:${BRAND.muted};text-decoration:underline">Unsubscribe</a>.<br>${esc(address)}
</td></tr>
</table></td></tr></table></body></html>`;
  const text = `${blocksText(filled)}\n\n--\nYou're getting this because you have a ${BRAND.name} account.\nUnsubscribe: ${unsubscribeUrl}\n${address}\n`;
  return { subject: subj, html, text };
}
