import type { Request, Response, NextFunction } from "express";

export function requireBearerAuth(req: Request, res: Response, next: NextFunction) {
  const expected = process.env.MCP_AUTH_TOKEN?.trim();
  if (!expected) {
    console.warn("WARNING: MCP_AUTH_TOKEN is not set; refusing all requests.");
    return res.status(500).json({ error: "Server misconfigured" });
  }
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  if (token !== expected) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  return next();
}
