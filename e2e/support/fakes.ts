// Stand-ins for Mailpit and for S3-compatible storage, for end-to-end tests only.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

async function body(request: IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

type Handler = (request: IncomingMessage, response: ServerResponse, url: URL) => Promise<void>;

function serve(port: number, handler: Handler) {
  const server = createServer((request, response) => {
    response.setHeader("Access-Control-Allow-Origin", "*");
    response.setHeader("Access-Control-Allow-Methods", "GET, PUT, HEAD, POST, DELETE");
    response.setHeader("Access-Control-Allow-Headers", "*");
    if (request.method === "OPTIONS") return void response.writeHead(204).end();

    handler(request, response, new URL(request.url ?? "/", "http://localhost")).catch(() => {
      response.writeHead(500).end();
    });
  });
  return new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, resolve);
  });
}

/** Accepts Mailpit's send call and lists what was sent to an address. */
export function startMail(port: number) {
  const inbox: { to: string; subject: string; text: string }[] = [];

  return serve(port, async (request, response, url) => {
    if (request.method === "POST" && url.pathname === "/api/v1/send") {
      const mail = JSON.parse((await body(request)).toString("utf8"));
      inbox.push({ to: mail.To[0].Email, subject: mail.Subject, text: mail.Text });
      response.writeHead(200, { "Content-Type": "application/json" }).end('{"ID":"1"}');
      return;
    }
    const to = url.searchParams.get("to");
    response
      .writeHead(200, { "Content-Type": "application/json" })
      .end(JSON.stringify(inbox.filter((mail) => mail.to === to)));
  });
}

/** Path-style PUT, GET, HEAD and DELETE, kept in memory. Signatures are not checked. */
export function startStorage(port: number) {
  const objects = new Map<string, { data: Buffer; type: string }>();

  return serve(port, async (request, response, url) => {
    const key = decodeURIComponent(url.pathname.slice(1));

    if (request.method === "PUT") {
      const type = request.headers["content-type"] ?? "application/octet-stream";
      objects.set(key, { data: await body(request), type });
      response.writeHead(200, { ETag: '"fake"' }).end();
      return;
    }
    if (request.method === "DELETE") {
      objects.delete(key);
      response.writeHead(204).end();
      return;
    }

    const object = objects.get(key);
    if (!object) {
      response
        .writeHead(404, { "Content-Type": "application/xml" })
        .end("<Error><Code>NoSuchKey</Code></Error>");
      return;
    }
    const disposition = url.searchParams.get("response-content-disposition");
    response.writeHead(200, {
      "Content-Type": object.type,
      "Content-Length": object.data.length,
      ...(disposition ? { "Content-Disposition": disposition } : {}),
    });
    response.end(request.method === "HEAD" ? undefined : object.data);
  });
}
