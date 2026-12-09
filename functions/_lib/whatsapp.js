export async function sendWhatsAppAlert(env, { to, fallbackText }) {
  const cleanPhone = String(to).replace(/\D/g, "");
  const recipient = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

  const rawFrom = env.TWILIO_WHATSAPP_FROM ? String(env.TWILIO_WHATSAPP_FROM).trim() : "";
  const fromNumber = rawFrom ? rawFrom : "whatsapp:+17372508034";

  const rawSid = env.TWILIO_CONTENT_SID ? String(env.TWILIO_CONTENT_SID).trim() : "";
  const contentSid = rawSid ? rawSid : "HXb5b62575e6e4ff6129ad7c8efe1f983e";

  const auth = btoa(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`);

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
