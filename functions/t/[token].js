import { sbFetch } from "../_lib/supabase.js";

const escapeHtml = (str = "") =>
  String(str).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

export async function onRequestGet({ params, env }) {
  const token = params.token;
  if (!/^[a-zA-Z0-9]{6,12}$/.test(token)) {
    return new Response("Invalid ClearTagg code.", { status: 400 });
  }

  const rows = await sbFetch(
    env,
    `tags?token=eq.${token}&select=token,pack_id,owner_first_name,owner_whatsapp,item_label,return_note,privacy_mode,is_active,packs(is_claimed,sku_type)`
  );

  if (!rows) {
    return new Response("Tag not found.", { status: 404 });
  }
  if (rows.length === 0) {
    return new Response("Tag not found.", { status: 404 });
  }

  const tag = rows[0];
  if (!tag.packs?.is_claimed) {
    return new Response(renderActivationHtml(tag), {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  return new Response(renderFinderHtml(tag), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

function renderActivationHtml(tag) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Activate ClearTagg Pack (${escapeHtml(tag.pack_id)})</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; margin: 0; padding: 20px; }
    .card { max-width: 440px; margin: 20px auto; background: #1e293b; padding: 24px; border-radius: 16px; }
    input, textarea { width: 100%; padding: 12px; margin: 8px 0 16px; border-radius: 8px; border: 1px solid #334155; background: #0f172a; color: #fff; box-sizing: border-box; }
    button { width: 100%; padding: 14px; background: #10b981; color: #052e16; font-weight: 700; border: none; border-radius: 10px; font-size: 16px; cursor: pointer; }
    label { font-size: 14px; color: #cbd5e1; }
    .consent { display: flex; gap: 10px; align-items: flex-start; font-size: 13px; margin-bottom: 16px; }
    .consent input { width: auto; margin-top: 3px; }
  </style>
</head>
<body>
  <div class="card">
    <h2>Activate Your ClearTagg Pack</h2>
    <p style="color:#94a3b8;font-size:14px;">Pack <strong>${escapeHtml(tag.pack_id)}</strong> • Activates all tags in this pack simultaneously.</p>
    <form id="activateForm">
      <label>Your First Name (shown to finder)</label>
      <input type="text" name="firstName" placeholder="e.g., Sufiyan" required maxlength="40" />
      <label>Your WhatsApp Number (10 digits — kept private)</label>
      <input type="tel" name="whatsapp" placeholder="e.g., 9876543210" required maxlength="15" />
      <label>Friendly Return Note</label>
      <textarea name="returnNote" rows="3">Hi! Thanks for finding my item. Please drop a quick message so we can arrange pickup—happy to offer a thank-you treat!</textarea>
      <input type="hidden" name="privacyMode" value="MASKED" />
      <div class="consent">
        <input type="checkbox" id="dpdp" required />
        <label for="dpdp">I consent to ClearTagg storing my WhatsApp number solely to deliver anonymous lost-and-found alerts under India's DPDP Act.</label>
      </div>
      <button type="submit">Activate All Tags in Pack</button>
    </form>
    <div id="result" style="margin-top:16px;font-size:14px;"></div>
  </div>
  <script>
    document.getElementById('activateForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = await fetch('/api/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: '${escapeHtml(tag.token)}',
          firstName: fd.get('firstName'),
          whatsapp: fd.get('whatsapp'),
          returnNote: fd.get('returnNote'),
          privacyMode: fd.get('privacyMode')
        })
      });
      const data = await res.json();
      if (res.ok) {
        document.getElementById('result').innerHTML =
          '<div style="background:#064e3b;padding:12px;border-radius:8px;"><strong>Activated!</strong> Bookmark your Owner Manage Link:<br><a style="color:#6ee7b7;word-break:break-all;" href="' + data.manageUrl + '">' + data.manageUrl + '</a><br><br><button onclick="location.reload()">Preview Finder Scan Page</button></div>';
      } else {
        const msg = data.error ? data.error : 'Activation failed';
        alert(msg);
      }
    };
  </script>
</body>
</html>`;
}

function renderFinderHtml(tag) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Found ${escapeHtml(tag.item_label)} - ClearTagg</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 20px; }
    .card { max-width: 440px; margin: 20px auto; background: #fff; padding: 24px; border-radius: 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
    .badge { display: inline-block; background: #dcfce7; color: #166534; padding: 4px 10px; border-radius: 99px; font-size: 12px; font-weight: 600; }
    .note { background: #f1f5f9; padding: 14px; border-radius: 10px; margin: 16px 0; font-size: 15px; line-height: 1.5; }
    input, textarea { width: 100%; padding: 12px; margin: 8px 0 14px; border-radius: 8px; border: 1px solid #cbd5e1; box-sizing: border-box; }
    .btn { display: block; text-align: center; width: 100%; padding: 14px; background: #16a34a; color: #fff; font-weight: 700; border: none; border-radius: 10px; font-size: 16px; cursor: pointer; box-sizing: border-box; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">Verified ClearTagg Item</span>
    <h2 style="margin:12px 0 4px;">${escapeHtml(tag.item_label)}</h2>
    <p style="margin:0;color:#64748b;">Belongs to <strong>${escapeHtml(tag.owner_first_name)}</strong></p>
    <div class="note">"${escapeHtml(tag.return_note)}"</div>
    <form id="finderForm">
      <label style="font-size:13px;font-weight:600;">Your WhatsApp Number (10 digits — hidden from owner)</label>
      <input type="tel" name="finderWhatsapp" placeholder="e.g., 9876543210" required maxlength="15" />
      <label style="font-size:13px;font-weight:600;">Where did you find it?</label>
      <textarea name="message" rows="2" placeholder="e.g., Found near cafeteria table 4" required></textarea>
      <button class="btn" type="submit">Notify Owner Anonymously</button>
    </form>
    <div id="status" style="margin-top:14px;font-size:14px;"></div>
  </div>
  <script>
    document.getElementById('finderForm').onsubmit = async (e) => {
      e.preventDefault();
      const statusBox = document.getElementById('status');
      statusBox.innerHTML = '<div style="color:#475569;">Sending alert...</div>';
      const fd = new FormData(e.target);
      try {
        const res = await fetch('/api/notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token: '${escapeHtml(tag.token)}',
            finderWhatsapp: fd.get('finderWhatsapp'),
            message: fd.get('message')
          })
        });
        const rawText = await res.text();
        let data = {};
        try { data = JSON.parse(rawText); } catch (_) { data = { error: rawText }; }
        const errMsg = data.error ? data.error : 'Server error (' + res.status + ')';
        statusBox.innerHTML = res.ok
          ? '<div style="background:#dcfce7;color:#166534;padding:12px;border-radius:8px;"><strong>Alert Sent!</strong> ' + data.info + '</div>'
          : '<div style="background:#fee2e2;color:#991b1b;padding:12px;border-radius:8px;"><strong>Error:</strong> ' + errMsg + '</div>';
      } catch (err) {
        statusBox.innerHTML = '<div style="background:#fee2e2;color:#991b1b;padding:12px;border-radius:8px;"><strong>Network Error:</strong> ' + err.message + '</div>';
      }
    };
  </script>
</body>
</html>`;
}
