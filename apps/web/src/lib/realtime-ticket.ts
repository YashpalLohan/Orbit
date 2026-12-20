let cachedTicket: { token: string; expiresAt: number } | null = null;
let ticketRequest: Promise<string> | null = null;
const cacheDurationMs = 3.5 * 60_000;

export async function getRealtimeTicket(): Promise<string> {
  if (cachedTicket && cachedTicket.expiresAt > Date.now()) return cachedTicket.token;
  if (ticketRequest) return ticketRequest;
  ticketRequest = fetch('/api/realtime-token', { cache: 'no-store' }).then(async (response) => {
    const result = await response.json() as { token?: string; error?: { message?: string } };
    if (!response.ok || !result.token) throw new Error(result.error?.message ?? 'Live connection is unavailable.');
    cachedTicket = { token: result.token, expiresAt: Date.now() + cacheDurationMs };
    return result.token;
  }).finally(() => { ticketRequest = null; });
  return ticketRequest;
}
