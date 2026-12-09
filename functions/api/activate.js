import { sbFetch } from "../_lib/supabase.js";

export async function onRequestPost({ request, env }) {
  const { token, firstName, whatsapp, returnNote, privacyMode } = await request.json();
  const rawWhatsapp = whatsapp ? whatsapp : "";
  const cleanDigits = String(rawWhatsapp).replace(/\D/g, "");
  const normalizedPhone = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;

  if (!token) return Response.json({ error: "Missing token." }, { status: 400 });
  if (!firstName) return Response.json({ error: "Please enter your first name." }, { status: 400 });
  if (normalizedPhone.length < 11) {
    return Response.json({ error: "Please enter a valid 10-digit WhatsApp number." }, { status: 400 });
  }

  const tags = await sbFetch(env, `tags?token=eq.${token}&select=pack_id,packs(is_claimed,manage_token)`);
  if (!tags?.length) return Response.json({ error: "Invalid tag." }, { status: 404 });
  if (tags[0].packs.is_claimed) return Response.json({ error: "Pack already claimed." }, { status: 409 });

  const packId = tags[0].pack_id;
  const manageToken = tags[0].packs.manage_token;
  const safeNote = returnNote ? returnNote.trim() : "";

  await sbFetch(env, `packs?pack_id=eq.${packId}`, {
    method: "PATCH",
    body: JSON.stringify({ is_claimed: true, dpdp_consent_at: new Date().toISOString() }),
  });

  await sbFetch(env, `tags?pack_id=eq.${packId}`, {
    method: "PATCH",
    body: JSON.stringify({
      owner_first_name: firstName.trim(),
      owner_whatsapp: normalizedPhone,
      return_note: safeNote,
      privacy_mode: privacyMode === "DIRECT" ? "DIRECT" : "MASKED",
    }),
  });

  const origin = env.APP_BASE_URL ? env.APP_BASE_URL : new URL(request.url).origin;
  return Response.json({
    ok: true,
    packId,
    manageUrl: `${origin}/api/manage?key=${manageToken}`,
  });
}
