export async function sendWhatsAppAlert(env, { to, fallbackText }) {
  const cleanPhone = String(to).replace(/\D/g, "");
  const recipient = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

  const fromNumber = env.TWILIO_WHATSAPP_FROM ? env.TWILIO_WHATSAPP_FROM : "whatsapp:+17372508034";
  const contentSid = env.TWILIO_CONTENT_SID ? env.TWILIO_CONTENT_SID : "HXb5b62575e6e4ff6129ad7c8efe1f983e";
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
    throw new Error(`Twilio error (${res.status}): ${errMsg}`);
  }
  return data;
}
