export async function sendWhatsAppAlert(env, { to, fallbackText }) {
  if (env.TELEGRAM_BOT_TOKEN) {
    const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: to.trim(), text: fallbackText }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(`Telegram error: ${data.description}`);
    return { telegram: true };
  }
  console.log(`[SANDBOX -> ${to}]`, fallbackText);
  return { sandbox: true };
}
