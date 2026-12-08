import { sbFetch } from "../_lib/supabase.js";
import { sendWhatsAppAlert } from "../_lib/whatsapp.js";

export async function onRequestPost({ request, env }) {
  const { token, finderWhatsapp, message } = await request.json();
  if (!token || !finderWhatsapp || !message) {
    return Response.json({ error: "All fields are required." }, { status: 400 });
  }

  const rows = await sbFetch(env, `tags?token=eq.${token}&select=*`);
  if (!rows?.length || !rows[0].is_active) {
    return Response.json({ error: "Tag inactive or not found." }, { status: 404 });
  }

  const tag = rows[0];
  if (tag.last_alert_at) {
    const elapsedMins = (Date.now() - new Date(tag.last_alert_at).getTime()) / 60000;
    if (elapsedMins < 60) {
      return Response.json(
        { error: `Owner was already notified recently. Please wait ${Math.ceil(60 - elapsedMins)} mins.` },
        { status: 429 }
      );
    }
  }

  const alias = `Finder #${Math.floor(10 + Math.random() * 89)}`;
  await sbFetch(env, "relay_sessions", {
    method: "POST",
    body: JSON.stringify({
      token: tag.token,
      finder_whatsapp: finderWhatsapp.trim().slice(0, 15),
      finder_alias: alias,
      status: "OPEN",
    }),
  });

  await sbFetch(env, `tags?token=eq.${tag.token}`, {
    method: "PATCH",
    body: JSON.stringify({ last_alert_at: new Date().toISOString() }),
  });

  const alertText = `ClearTagg Alert (${tag.item_label}): ${alias} (${finderWhatsapp.trim()}) says "${message}".`;
  await sendWhatsAppAlert(env, { to: tag.owner_whatsapp, fallbackText: alertText });

  return Response.json({
    ok: true,
    info: `Owner notified securely (${alias}).`,
  });
}
