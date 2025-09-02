import "dotenv/config";
import express, { type Request, type Response } from "express";
import cors from "cors";
import { randomUUID } from "node:crypto";

import { createServer } from "./serverfactory.js";
import { requireBearerAuth } from "./auth.js";

import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";

/**
 * Streamable HTTP transport with session management + Bearer auth.
 */

const app = express();
app.use(express.json());

// Optional: set CORS if you will connect from a browser client.
app.use(
  cors({
    origin: "*", // tighten in production
    exposedHeaders: ["Mcp-Session-Id"],
    allowedHeaders: ["Content-Type", "mcp-session-id", "authorization"]
  })
);

// Store active transports and servers by sessionId
const transports: Record<string, StreamableHTTPServerTransport> = {};
const servers: Record<string, ReturnType<typeof createServer>> = {};

function cleanup(sessionId: string) {
  const t = transports[sessionId];
  const s = servers[sessionId];
  if (t) {
    try {
      t.close();
    } catch {}
    delete transports[sessionId];
  }
  if (s) {
    try {
      s.close();
    } catch {}
    delete servers[sessionId];
  }
}

// POST /mcp — client->server requests (JSON-RPC)
app.post("/mcp", requireBearerAuth, async (req: Request, res: Response) => {
  try {
    const sessionIdHeader = req.headers["mcp-session-id"] as string | undefined;

    let transport: StreamableHTTPServerTransport | undefined;

    if (sessionIdHeader && transports[sessionIdHeader]) {
      transport = transports[sessionIdHeader];
    } else if (!sessionIdHeader && isInitializeRequest(req.body)) {
      // Create transport + MCP server for a fresh session
      transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
        onsessioninitialized: (sid) => {
          transports[sid] = transport!;
        }
      });

      transport.onclose = () => {
        if (transport?.sessionId) cleanup(transport.sessionId);
      };

      const server = createServer();
      servers[(transport as any).sessionId ?? ""] = server;
      await server.connect(transport);
    } else {
      return res.status(400).json({
        jsonrpc: "2.0",
        error: { code: -32000, message: "Bad Request: No valid session ID provided" },
        id: null
      });
    }

    await transport.handleRequest(req, res, req.body);
  } catch (err: any) {
    console.error("POST /mcp error:", err);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal server error" },
        id: null
      });
    }
  }
});

// GET /mcp — server->client notifications (SSE)
app.get("/mcp", requireBearerAuth, async (req: Request, res: Response) => {
  const sessionId = req.headers["mcp-session-id"] as string | undefined;
  if (!sessionId || !transports[sessionId]) {
    return res.status(400).send("Invalid or missing session ID");
  }
  await transports[sessionId].handleRequest(req, res);
});

// DELETE /mcp — end a session
app.delete("/mcp", requireBearerAuth, async (req: Request, res: Response) => {
  const sessionId = req.headers["mcp-session-id"] as string | undefined;
  if (!sessionId || !transports[sessionId]) {
    return res.status(400).send("Invalid or missing session ID");
  }
  cleanup(sessionId);
  res.status(204).end();
});

// Boot
const PORT = Number(process.env.PORT ?? 3000);
app.listen(PORT, () => {
  console.log(`Train MCP server listening on http://localhost:${PORT}`);
});



