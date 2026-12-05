export const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

type Opts = {
  heading: string;
  preheader?: string;
  intro?: string; // plain text, escaped for you
  rows?: [label: string, value: string][]; // plain text, escaped for you
  button?: { label: string; url: string };
  note?: string; // small text under the button
  footer?: string;
};

export function emailLayout(o: Opts): string {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://despr8.com.ng";
  const font = "Helvetica,Arial,sans-serif";

  const rows = (o.rows ?? [])
    .map(
      ([k, v]) => `<tr>
        <td style="padding:6px 0;font:14px ${font};color:#74767e;width:110px;vertical-align:top">${esc(k)}</td>
        <td style="padding:6px 0;font:600 14px ${font};color:#222325">${esc(v)}</td>
      </tr>`
    )
    .join("");

  return `<!doctype html>
<html><body style="margin:0;padding:0;background:#ffffff">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(o.preheader ?? o.heading)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff">
<tr><td align="center" style="padding:32px 16px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px">
    <tr><td align="center" style="padding-bottom:20px">
      <img src="${site}/logo.png" alt="Despariat" width="56" height="56" style="display:block;border:0;border-radius:50%">
    </td></tr>
    <tr><td align="center" style="padding-bottom:20px;font:700 24px ${font};color:#222325">${esc(o.heading)}</td></tr>
    <tr><td style="border-top:1px solid #dadbdd;padding-top:20px"></td></tr>
    ${o.intro ? `<tr><td style="padding-bottom:12px;font:15px/1.5 ${font};color:#222325">${esc(o.intro)}</td></tr>` : ""}
    ${rows ? `<tr><td style="padding-bottom:20px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table></td></tr>` : ""}
    ${
      o.button
        ? `<tr><td align="center" style="padding:8px 0 24px">
      <a href="${o.button.url}" style="display:inline-block;background:#ffd814;color:#111111;font:700 15px ${font};text-decoration:none;padding:14px 32px;border-radius:8px">${esc(o.button.label)}</a>
    </td></tr>`
        : ""
    }
    ${o.note ? `<tr><td style="padding-bottom:20px;font:13px/1.5 ${font};color:#74767e">${esc(o.note)}</td></tr>` : ""}
    <tr><td style="border-top:1px solid #dadbdd;padding-top:16px;font:12px/1.5 ${font};color:#74767e" align="center">
      ${esc(o.footer ?? "You are receiving this because you are a moderator on Despariat.")}<br>
      &copy; Despariat ${new Date().getFullYear()}
    </td></tr>
  </table>
</td></tr>
</table>
</body></html>`;
}
