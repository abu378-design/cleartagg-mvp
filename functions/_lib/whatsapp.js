async function resolveContentSid(env, auth) {
  const configured = env.TWILIO_CONTENT_SID ? String(env.TWILIO_CONTENT_SID).trim() : "";
  if (configured) return configured;

  const listRes = await fetch("https://content.twilio.com/v1/Content?PageSize=20", {
    headers: { Authorization: `Basic ${auth}` },
  });
  if (listRes.ok) {
    const listData = await listRes.json();
    const contents = Array.isArray(listData.contents) ? listData.contents : [];
    if (contents.length > 0 && contents[0].sid) {
      return contents[0].sid;
    }
  }
  return "";
}

export async function sendWhatsAppAlert(env, { to, fallbackText }) {
  const cleanPhone = String(to).replace(/\D/g, "");
  const recipient = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

  const rawFrom = env.TWILIO_WHATSAPP_FROM ? String(env.TWILIO_WHATSAPP_FROM).trim() : "";
  const fromNumber = rawFrom ? rawFrom : "whatsapp:+17372508034";
  const auth = btoa(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`);

  const contentSid = await resolveContentSid(env, auth);
  if (!contentSid) {
    throw new Error(
      "No Twilio ContentSid found. Copy the HX... ContentSid from Twilio Console -> Home -> Send a WhatsApp message (scroll inside the inner white card to Step 3) and save it as TWILIO_CONTENT_SID in Cloudflare."
    );
  }

  const params = new URLSearchParams();
  params.append("From", fromNumber);
  params.append("To", `whatsapp:+${recipient}`);
  params.append("ContentSid", contentSid);
  params.append(
    "ContentVariables",
    JSON.stringify({
      1: "ClearTagg Alert",
      2: fallbackText,
    })
  );

  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    }
  );

  const data = await res.json();
  if (!res.ok) {
    const errMsg = data.message ? data.message : JSON.stringify(data);
    throw new Error(`Twilio error (${res.status}) [SID=${contentSid}]: ${errMsg}`);
  }
  return data;
}
