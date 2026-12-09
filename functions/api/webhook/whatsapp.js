import { sbFetch } from "../../_lib/supabase.js";
import { sendWhatsAppAlert } from "../../_lib/whatsapp.js";

const twimlOk = () =>
  new Response("<Response></Response>", {
    status: 200,
    headers: { "Content-Type": "text/xml" },
  });

export async function onRequestPost({ request, env }) {
  const formData = await request.formData();
  const fromVal = formData.get("From");
  const bodyVal = formData.get("Body");
  const rawFrom = fromVal ? String(fromVal) : "";
  const text = bodyVal ? String(bodyVal).trim() : "";

  if (!rawFrom) return twimlOk();
  if (!text) return twimlOk();

  const sender = rawFrom.replace(/\D/g, "");
  const nowIso = new Date().toISOString();

  // 1. Finder -> Owner
  const finderSessions = await sbFetch(
    env,
    `relay_sessions?finder_whatsapp=like.*${sender.slice(-10)}&status=eq.OPEN&expires_at=gt.${nowIso}&order=created_at.desc&limit=1&select=*,tags(owner_whatsapp,item_label)`
  );

  if (finderSessions?.length) {
    const s = finderSessions[0];
    await sendWhatsAppAlert(env, {
      to: s.tags.owner_whatsapp,
      fallbackText: `[${s.finder_alias} • ${s.tags.item_label}]: ${text}`,
    });
    return twimlOk();
  }

  // 2. Owner -> Finder
  const ownerTags = await sbFetch(
    env,
    `tags?owner_whatsapp=like.*${sender.slice(-10)}&select=token,owner_first_name,item_label`
  );

  if (ownerTags?.length) {
    const tokenList = ownerTags.map((t) => t.token).join(",");
    const ownerSessions = await sbFetch(
      env,
      `relay_sessions?token=in.(${tokenList})&status=eq.OPEN&expires_at=gt.${nowIso}&order=created_at.desc&limit=1`
    );

    if (ownerSessions?.length) {
      const s = ownerSessions[0];
      const foundTag = ownerTags.find((t) => t.token === s.token);
      const matchedTag = foundTag ? foundTag : ownerTags[0];

      if (text.toUpperCase() === "BLOCK") {
        await sbFetch(env, `relay_sessions?session_id=eq.${s.session_id}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "BLOCKED" }),
        });
        await sendWhatsAppAlert(env, {
          to: sender,
          fallbackText: `Blocked ${s.finder_alias}.`,
        });
      } else {
        await sendWhatsAppAlert(env, {
          to: s.finder_whatsapp,
          fallbackText: `[${matchedTag.owner_first_name} • ${matchedTag.item_label}]: ${text}`,
        });
      }
    }
  }

  return twimlOk();
}
