import type { ChatEvent } from '../../netlify/lib/ia/stream';

/** Crea un stream de bytes que entrega cada texto como un trozo aparte. */
export const streamFrom = (chunks: string[]): ReadableStream<Uint8Array> => {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
};

/** Lee un stream NDJSON completo y devuelve sus eventos. */
export const readEvents = async (stream: ReadableStream<Uint8Array>): Promise<ChatEvent[]> => {
  const text = await new Response(stream).text();
  return text
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as ChatEvent);
};
