const maxBodySize = 16 * 1024;

export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function readJson(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "")) {
    throw new RequestError(415, "Content-Type must be application/json.");
  }
  if (Number(request.headers.get("content-length")) > maxBodySize) {
    throw new RequestError(413, "The request body exceeds 16 KiB.");
  }
  if (!request.body) throw new RequestError(400, "A JSON request body is required.");
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBodySize) {
        await reader.cancel().catch(() => {});
        throw new RequestError(413, "The request body exceeds 16 KiB.");
      }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw new RequestError(400, "The request body is not valid JSON.");
  } finally {
    reader.releaseLock();
  }
}
