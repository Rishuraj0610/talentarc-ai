import fs from "fs";
import path from "path";
import express from "express";
import { createServer as createViteServer } from "vite";
import app from "./server/app";
import { getServerEnv } from "./server/env";

const env = getServerEnv();
const PORT = env.PORT || 3000;

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";
  const distPath = path.resolve(process.cwd(), "dist");

  if (isProd && fs.existsSync(distPath)) {
    // Production: serve built static assets from dist
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    // Development or fallback: attach Vite SPA middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[TalentArc Engine] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

