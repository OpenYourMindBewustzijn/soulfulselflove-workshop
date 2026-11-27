// Stuurt een ingevuld workshopformulier via Resend naar Soulful Selflove.
// Nodig in Vercel: environment variable RESEND_API_KEY.

const TO = "info@soulfulselflove.com";
const FROM = "Soulful Selflove formulier <formulier@oymb.nl>";

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false });

  let body = req.body || {};
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }

  if (body._honey) return res.status(200).json({ ok: true }); // spam

  const naam = String(body.naam || "").trim().slice(0, 200);
  const email = String(body.email || "").trim().slice(0, 200);
  const telefoon = String(body.telefoon || "").trim().slice(0, 50);
  const interesse = Array.isArray(body.interesse) ? body.interesse.map(String).slice(0, 10) : [];
  const bericht = String(body.bericht || "").trim().slice(0, 3000);
  const workshop = String(body.workshop || "").trim().slice(0, 200);

  if (!naam || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, message: "Naam of e-mail ontbreekt" });
  }
  if (!process.env.RESEND_API_KEY) {
    return res.status(500).json({ ok: false, message: "RESEND_API_KEY ontbreekt" });
  }

  const rij = (k, v) => `<tr><td style="padding:6px 12px;font-weight:bold;vertical-align:top">${esc(k)}</td><td style="padding:6px 12px;white-space:pre-line">${esc(v)}</td></tr>`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#3b2f2a">
    <h2 style="color:#9c5139">Nieuwe aanmelding – ${esc(workshop || "workshop")}</h2>
    <table style="border-collapse:collapse">
      ${rij("Naam", naam)}
      ${rij("E-mail", email)}
      ${rij("Telefoon", telefoon || "–")}
      ${rij("Interesse", interesse.length ? interesse.join(", ") : "Nog niets gekozen")}
      ${rij("Bericht", bericht || "–")}
      ${rij("Workshop", workshop || "–")}
    </table>
    <p style="color:#7a6a62;font-size:13px">Antwoord op deze mail om direct naar ${esc(naam)} te mailen.</p>
  </div>`;

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: FROM,
      to: [TO],
      reply_to: email,
      subject: `Nieuwe aanmelding: ${naam} – Workshop Rebuild Amsterdam`,
      html,
    }),
  });

  if (!r.ok) {
    const t = await r.text();
    console.error("Resend fout", r.status, t);
    return res.status(502).json({ ok: false, message: "Mail versturen mislukt" });
  }
  return res.status(200).json({ ok: true });
}
