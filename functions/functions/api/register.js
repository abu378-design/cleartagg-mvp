import { sbFetch } from "../_lib/supabase.js";

function randomCode(len) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export async function onRequestPost({ request, env }) {
  const { firstName, whatsapp, itemLabel, returnNote } = await request.json();
  const cleanDigits = String(whatsapp || "").replace(/\D/g, "");
  const normalized = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;

  if (!firstName?.trim() || normalized.length < 11) {
    return Response.json({ error: "Enter a valid first name and 10-digit WhatsApp number." }, { status: 400 });
  }

  const packId = `PK-${randomCode(6).toUpperCase()}`;
  const token = randomCode(8);
  const manageToken = `mng_${randomCode(20)}`;
  const label = itemLabel?.trim() ? itemLabel.trim() : "Personal Item";
  const note = returnNote?.trim()
    ? returnNote.trim()
    : "Hi! Thanks for finding my item. Please drop a quick message so we can arrange pickup!";

  await sbFetch(env, "packs", {
    method: "POST",
    body: JSON.stringify({
      pack_id: packId,
      sku_type: "EDC",
      is_claimed: true,
      manage_token: manageToken,
      dpdp_consent_at: new Date().toISOString(),
    }),
  });

  await sbFetch(env, "tags", {
    method: "POST",
    body: JSON.stringify({
      token,
      pack_id: packId,
      owner_first_name: firstName.trim(),
      owner_whatsapp: normalized,
      item_label: label,
      return_note: note,
      privacy_mode: "MASKED",
      is_active: true,
    }),
  });

  const origin = new URL(request.url).origin;
  return Response.json({
    ok: true,
    token,
    tagUrl: `${origin}/t/${token}`,
    manageUrl: `${origin}/manage/${manageToken}`,
  });
}
