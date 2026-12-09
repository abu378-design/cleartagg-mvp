import { sbFetch } from "../_lib/supabase.js";
import { sendWhatsAppAlert } from "../_lib/whatsapp.js";

export async function onRequestPost({ request, env }) {
  const { token, finderWhatsapp, message } = await request.json();
  const rawFinder = finderWhatsapp ? finderWhatsapp : "";
  const cleanDigits = String(rawFinder).replace(/\D/g, "");
  const normalizedFinder = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;

  if (!token) return Response.json({ error: "Missing token." }, { status: 400 });
  if (normalizedFinder.length < 11) {
    return Response.json({ error: "Enter a valid 10-digit WhatsApp number." }, { status: 400 });
  }
  if (!message?.trim()) {
    return Response.json({ error: "Please enter a location note." }, { status: 400 });
  }

  const rows = await sbFetch(env, `tags?token=eq.${token}&select=*`);
  if (!rows?.length) {
    return Response.json({ error: "Tag not found." }, { status: 404 });
  }
  if (!rows[0].is_active) {
    return Response.json({ error: "Tag is currently inactive." }, { status: 404 });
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
      finder_whatsapp: normalizedFinder,
      finder_alias: alias,
      status: "OPEN",
    }),
  });

  await sbFetch(env, `tags?token=eq.${tag.token}`, {
    method: "PATCH",
    body: JSON.stringify({ last_alert_at: new Date().toISOString() }),
  });

  const alertText = `ClearTagg Alert (${tag.item_label}): ${alias} says "${message.trim()}". Reply to this message to chat anonymously (your number stays hidden), or reply BLOCK to ignore.`;

  await sendWhatsAppAlert(env, {
    to: tag.owner_whatsapp,
    fallbackText: alertText,
  });

  return Response.json({
    ok: true,
    info: `Owner notified on WhatsApp (${alias}). Your number stays hidden.`,
  });
}
