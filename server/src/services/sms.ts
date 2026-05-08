import axios from 'axios';

const SEMAPHORE_URL = 'https://api.semaphore.co/api/v4/messages';

export async function sendSms(to: string, message: string): Promise<void> {
  const apiKey = process.env.SEMAPHORE_API_KEY;
  if (!apiKey) {
    console.warn('[SMS] SEMAPHORE_API_KEY not set — skipping SMS');
    return;
  }

  try {
    await axios.post(SEMAPHORE_URL, {
      apikey: apiKey,
      number: to,
      message,
      sendername: process.env.SEMAPHORE_SENDER_NAME ?? 'HAUTO',
    });
    console.log(`[SMS] Sent to ${to}`);
  } catch (err) {
    // Log but never crash the server over a failed SMS
    console.error('[SMS] Failed to send:', err instanceof Error ? err.message : err);
  }
}
