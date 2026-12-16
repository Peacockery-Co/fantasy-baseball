export function inviteEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.INVITE_FROM?.trim());
}

export async function sendMagicLink(to: string, url: string): Promise<"sent" | "unconfigured" | "failed"> {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.INVITE_FROM?.trim();
  if (!key || !from) return "unconfigured";
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: "Sign in to your FBA team",
        text: `Use this link to sign in to your team. It works once and expires in 7 days.\n\n${url}\n`,
      }),
    });
    return response.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
