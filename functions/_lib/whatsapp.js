export async function sendWhatsAppAlert(env, { to, fallbackText }) {
  const cleanPhone = String(to).replace(/\D/g, "");
  const recipient = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

  const fromNumber = env.TWILIO_WHATSAPP_FROM ? env.TWILIO_WHATSAPP_FROM : "whatsapp:+14155238886";
  const auth = btoa(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`);

  const params = new URLSearchParams();
  params.append("From", fromNumber);
  params.append("To", `whatsapp:+${recipient}`);
  params.append("Body", fallbackText);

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
