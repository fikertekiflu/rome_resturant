import { guard, listeners } from '@/lib/server';

export const dynamic = 'force-dynamic';

// Server-sent events: the dashboard hears about new orders instantly.
export async function GET(req: Request) {
  const denied = await guard();
  if (denied) return denied;

  const encoder = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream({
    start(controller) {
      const send = (text: string) => {
        try { controller.enqueue(encoder.encode(text)); } catch { cleanup(); }
      };
      const listener = (event: string, data: unknown) =>
        send(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      const ping = setInterval(() => send(': ping\n\n'), 25_000);
      listeners.add(listener);
      send('retry: 3000\n\n');
      cleanup = () => {
        clearInterval(ping);
        listeners.delete(listener);
      };
      req.signal.addEventListener('abort', () => {
        cleanup();
        try { controller.close(); } catch {}
      });
    },
    cancel() { cleanup(); },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
