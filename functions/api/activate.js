import { sbFetch } from "../_lib/supabase.js";

export async function onRequestPost({ request, env }) {
  const { token, firstName, whatsapp, returnNote, privacyMode } = await request.json();
  const cleanDigits = String(whatsapp || "").replace(/\D/g, "");
  const normalizedPhone = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;

  if (!token || !firstName || normalizedPhone.length < 11) {
    return Response.json({ error: "Please enter a valid 10-digit WhatsApp number." }, { status: 400 });
  }

  const tags = await sbFetch(env, `tags?token=eq.${token}&select=pack_id,packs(is_claimed,manage_token)`);
  if (!tags?.length) return Response.json({ error: "Invalid tag." }, { status: 404 });
  if (tags[0].packs.is_claimed) return Response.json({ error: "Pack already claimed." }, { status: 409 });

  const packId = tags[0].pack_id;
  const manageToken = tags[0].packs.manage_token;

  await sbFetch(env, `packs?pack_id=eq.${packId}`, {
    method: "PATCH",
    body: JSON.stringify({ is_claimed: true, dpdp_consent_at: new Date().toISOString() }),
  });

  await sbFetch(env, `tags?pack_id=eq.${packId}`, {
    method: "PATCH",
    body: JSON.stringify({
      owner_first_name: firstName.trim(),
      owner_whatsapp: normalizedPhone,
      return_note: (returnNote || "").trim(),
      privacy_mode: privacyMode === "DIRECT" ? "DIRECT" : "MASKED",
    }),
  });

  const origin = env.APP_BASE_URL || new URL(request.url).origin;
  return Response.json({
    ok: true,
    packId,
    manageUrl: `${origin}/api/manage?key=${manageToken}`,
  });
}
