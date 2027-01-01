import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const DATA_FILE = path.resolve(process.cwd(), "lifeos-data.json");
const WIDGET_VBS = path.resolve(process.cwd(), "desktop-widget", "Launch-Widget-Silent.vbs");

/**
 * Local-only bridge between the browser Dashboard and the native Windows Desktop Sticky Note.
 * Reads & writes lifeos-data.json in the project root. Safely ignored during static production builds.
 */
function lifeosLocalSyncPlugin(): Plugin {
  return {
    name: "lifeos-local-sync",
    configureServer(server) {
      server.middlewares.use("/api/open-widget", (req, res) => {
        res.setHeader("Content-Type", "application/json");
        if (req.method === "POST" && fs.existsSync(WIDGET_VBS)) {
          spawn("wscript.exe", [WIDGET_VBS], { detached: true, stdio: "ignore" }).unref();
          res.statusCode = 200;
          res.end(JSON.stringify({ ok: true }));
          return;
        }
        res.statusCode = 404;
        res.end(JSON.stringify({ ok: false }));
      });

      server.middlewares.use("/api/state", (req, res) => {
        res.setHeader("Content-Type", "application/json");
        res.setHeader("Cache-Control", "no-store");

        if (req.method === "GET") {
          try {
            if (!fs.existsSync(DATA_FILE)) {
              res.statusCode = 404;
              res.end(JSON.stringify({ ok: false, missing: true }));
              return;
            }
            const raw = fs.readFileSync(DATA_FILE, "utf8");
            res.statusCode = 200;
            res.end(raw);
          } catch {
            res.statusCode = 500;
            res.end(JSON.stringify({ ok: false }));
          }
          return;
        }

        if (req.method === "POST") {
          let body = "";
          req.on("data", (chunk) => {
            body += String(chunk);
          });
          req.on("end", () => {
            try {
              const parsed = JSON.parse(body);
              const tmpFile = `${DATA_FILE}.tmp`;
              fs.writeFileSync(tmpFile, JSON.stringify(parsed, null, 2), "utf8");
              fs.renameSync(tmpFile, DATA_FILE);
              res.statusCode = 200;
              res.end(JSON.stringify({ ok: true }));
            } catch {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: "Invalid JSON" }));
            }
          });
          return;
        }

        res.statusCode = 405;
        res.end(JSON.stringify({ ok: false, error: "Method not allowed" }));
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), lifeosLocalSyncPlugin()],
});
