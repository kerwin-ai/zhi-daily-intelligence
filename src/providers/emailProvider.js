export async function sendBriefingEmail(briefing, recipient) {
  if (!recipient || !process.env.EMAIL_API_KEY) {
    return {
      sent: false,
      reason: "Email provider is not configured.",
      briefingId: briefing.id
    };
  }

  return {
    sent: false,
    reason: "Email integration placeholder. Configure a transactional provider adapter.",
    briefingId: briefing.id
  };
}
