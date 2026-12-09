async function getOrCreateContentSid(env, auth) {
  const configured = env.TWILIO_CONTENT_SID ? String(env.TWILIO_CONTENT_SID).trim() : "";
  if (configured) return configured;

  const listRes = await fetch("https://content.twilio.com/v1/Content?PageSize=20", {
    headers: { Authorization: `Basic ${auth}` },
  });
  if (listRes.ok) {
    const listData = await listRes.json();
    const contents = Array.isArray(listData.contents) ? listData.contents : [];
    const existing = contents.find((c) => c.friendly_name === "cleartagg_alert_v1") || contents[0];
    if (existing?.sid) return existing.sid;
  }

  const createRes = await fetch("https://content.twilio.com/v1/Content", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      friendly_name: "cleartagg_alert_v1",
      language: "en",
      variables: {
        1: "ClearTagg Alert: Item found near main gate.",
      },
      types: {
        "twilio/text": {
          body: "{{1}}",
        },
      },
    }),
  });

  const createData = await createRes.json();
  if (!createRes.ok || !createData.sid) {
    const reason = createData.message ? createData.message : JSON.stringify(createData);
    throw new Error(`Twilio template creation failed (${createRes.status}): ${reason}`);
  }
  return createData.sid;
}

export async function sendWhatsAppAlert(env, { to, fallbackText }) {
  const cleanPhone = String(to).replace(/\D/g, "");
  const recipient = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

  const rawFrom = env.TWILIO_WHATSAPP_FROM ? String(env.TWILIO_WHATSAPP_FROM).trim() : "";
  const fromNumber = rawFrom ? rawFrom : "whatsapp:+17372508034";
  const auth = btoa(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`);

  const contentSid = await getOrCreateContentSid(env, auth);

  const params = new URLSearchParams();
  params.append("From", fromNumber);
  params.append("To", `whatsapp:+${recipient}`);
  params.append("ContentSid", contentSid);
  params.append(
    "ContentVariables",
    JSON.stringify({
      1: fallbackText,
      2: "Reply to chat anonymously or reply BLOCK to ignore.",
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
