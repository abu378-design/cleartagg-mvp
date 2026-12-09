export async function onRequestGet() {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>New Owner Registration - ClearTagg</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; margin: 0; padding: 20px; }
    .card { max-width: 440px; margin: 20px auto; background: #1e293b; padding: 24px; border-radius: 16px; }
    input, textarea { width: 100%; padding: 12px; margin: 8px 0 16px; border-radius: 8px; border: 1px solid #334155; background: #0f172a; color: #fff; box-sizing: border-box; }
    button { width: 100%; padding: 14px; background: #10b981; color: #052e16; font-weight: 700; border: none; border-radius: 10px; font-size: 16px; cursor: pointer; }
    label { font-size: 14px; color: #cbd5e1; }
  </style>
</head>
<body>
  <div class="card">
    <h2>Register New Owner Profile</h2>
    <p style="color:#94a3b8;font-size:14px;">Generate a fresh ClearTagg link for a new owner profile.</p>
    <form id="regForm">
      <label>Owner First Name</label>
      <input type="text" name="firstName" placeholder="e.g., Aarav" required maxlength="40" />
      <label>Owner WhatsApp Number (10 digits)</label>
      <input type="tel" name="whatsapp" placeholder="e.g., 6206225788" required maxlength="15" />
      <label>Item Label</label>
      <input type="text" name="itemLabel" placeholder="e.g., Backpack, Keys, Wallet" required maxlength="40" />
      <label>Friendly Return Note</label>
      <textarea name="returnNote" rows="3">Hi! Thanks for finding my item. Please drop a quick message so we can arrange pickup!</textarea>
      <button type="submit">Create Owner Profile & Tag Link</button>
    </form>
    <div id="out" style="margin-top:16px;font-size:14px;"></div>
  </div>
  <script>
    document.getElementById('regForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: fd.get('firstName'),
          whatsapp: fd.get('whatsapp'),
          itemLabel: fd.get('itemLabel'),
          returnNote: fd.get('returnNote')
        })
      });
      const data = await res.json();
      const out = document.getElementById('out');
      if (res.ok) {
        out.innerHTML = '<div style="background:#064e3b;padding:14px;border-radius:8px;line-height:1.6;">' +
          '<strong>Profile Created!</strong><br>' +
          'Finder Scan Link: <a style="color:#6ee7b7;word-break:break-all;" href="' + data.tagUrl + '">' + data.tagUrl + '</a><br>' +
          'Owner Manage Link: <a style="color:#6ee7b7;word-break:break-all;" href="' + data.manageUrl + '">' + data.manageUrl + '</a>' +
          '</div>';
      } else {
        out.innerHTML = '<div style="background:#7f1d1d;padding:12px;border-radius:8px;">' + (data.error || 'Registration failed') + '</div>';
      }
    };
  </script>
</body>
</html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
