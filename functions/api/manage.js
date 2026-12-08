import { sbFetch } from "../_lib/supabase.js";

export async function onRequestGet({ request, env }) {
  const key = new URL(request.url).searchParams.get("key");
  if (!key) return new Response("Missing manage key", { status: 400 });

  const packs = await sbFetch(env, `packs?manage_token=eq.${key}&select=pack_id,sku_type,tags(token,item_label,privacy_mode)`);
  if (!packs?.length) return new Response("Invalid or deleted pack.", { status: 404 });

  const pack = packs[0];
  const rowsHtml = pack.tags.map(t => `
    <div style="background:#0f172a;padding:12px;border-radius:8px;margin-bottom:10px;">
      <small style="color:#94a3b8;">QR Token: ${t.token}</small>
      <input data-token="${t.token}" class="lbl" value="${t.item_label}" style="width:100%;padding:8px;margin-top:6px;border-radius:6px;border:1px solid #334155;background:#1e293b;color:#fff;box-sizing:border-box;" />
    </div>`).join("");

  return new Response(`<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Manage ${pack.pack_id}</title></head>
  <body style="font-family:system-ui;background:#0f172a;color:#fff;padding:20px;">
    <div style="max-width:440px;margin:auto;background:#1e293b;padding:20px;border-radius:16px;">
      <h2>Manage Pack ${pack.pack_id}</h2>
      ${rowsHtml}
      <button onclick="save()" style="width:100%;padding:12px;background:#10b981;color:#052e16;font-weight:700;border:none;border-radius:8px;margin-top:8px;">Save Item Labels</button>
      <button onclick="wipe()" style="width:100%;padding:12px;background:#ef4444;color:#fff;font-weight:700;border:none;border-radius:8px;margin-top:12px;">Delete My Data & Reset Pack (DPDP)</button>
    </div>
    <script>
      async function save() {
        const updates = [...document.querySelectorAll('.lbl')].map(el => ({ token: el.dataset.token, item_label: el.value, privacy_mode: 'MASKED' }));
        await fetch('/api/manage', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ key: '${key}', action: 'UPDATE_LABELS', updates }) });
        alert('Labels updated!');
      }
      async function wipe() {
        if (!confirm('Permanently delete your contact info and reset all tags?')) return;
        await fetch('/api/manage', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ key: '${key}', action: 'DELETE_DATA' }) });
        alert('Data deleted! Pack is now unclaimed.');
        location.href = '/t/${pack.tags[0]?.token || ""}';
      }
    </script>
  </body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

export async function onRequestPost({ request, env }) {
  const { key, action, updates } = await request.json();
  const packs = await sbFetch(env, `packs?manage_token=eq.${key}&select=pack_id`);
  if (!packs?.length) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const packId = packs[0].pack_id;
  if (action === "DELETE_DATA") {
    await sbFetch(env, `tags?pack_id=eq.${packId}`, {
      method: "PATCH",
      body: JSON.stringify({ owner_first_name: null, owner_whatsapp: null, return_note: null, is_active: false }),
    });
    await sbFetch(env, `packs?pack_id=eq.${packId}`, {
      method: "PATCH",
      body: JSON.stringify({ is_claimed: false, dpdp_consent_at: null }),
    });
    return Response.json({ ok: true });
  }

  if (action === "UPDATE_LABELS" && Array.isArray(updates)) {
    for (const item of updates) {
      await sbFetch(env, `tags?token=eq.${item.token}&pack_id=eq.${packId}`, {
        method: "PATCH",
        body: JSON.stringify({ item_label: item.item_label, privacy_mode: item.privacy_mode }),
      });
    }
    return Response.json({ ok: true });
  }

  return Response.json({ error: "Invalid action" }, { status: 400 });
}
