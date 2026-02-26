import express, { Request, Response } from "express";
import { createServer as createViteServer } from "vite";
import { spawn } from "child_process";
import path from "path";
import http from "http";
import fs from "fs";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // 1. Spawn Pathway Python Server (Optional)
  if (process.env.SKIP_PATHWAY_SPAWN === "true") {
    console.log("Skipping Pathway spawn. Connecting to existing server at http://localhost:8000");
  } else {
    // ================================
    // 1️⃣ SPAWN PATHWAY ENGINE (FORCE WSL PYTHON)
    // ================================
    console.log("🚀 Starting Pathway Python Engine (WSL forced mode)...");

    const pythonProcess = spawn(
      "bash",
      [
        "-c",
        "source agro_env/bin/activate && python pathway_server.py"
      ],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          FIREBASE_DATABASE_URL:
            "https://hack-for-green-default-rtdb.firebaseio.com/sensor_data.json",
        },
        stdio: "inherit",
      }
    );

    pythonProcess.on("close", (code) => {
      console.log(`⚠️ Pathway process exited with code ${code}`);
    });
  }

  // 2. API Routes
  app.get("/api/health", (req: Request, res: Response) => {
    res.json({ status: "ok", pathway: "spawning" });
  });

  // Proxy to Pathway Python Server
  app.get("/api/pathway/sensor", (req: Request, res: Response) => {
    const options = {
      hostname: '127.0.0.1',
      port: 8000,
      path: '/sensor',
      method: 'GET',
      timeout: 3000
    };

    const proxyReq = http.request(options, (proxyRes) => {
      let data = '';
      proxyRes.on('data', (chunk) => { data += chunk; });
      proxyRes.on('end', () => {
        try {
          if (proxyRes.statusCode === 401) {
            throw new Error("401 Unauthorized");
          }
          res.json(JSON.parse(data));
        } catch (e) {
          sendFallback(res, `Parse error or 401: ${data}`);
        }
      });
    });

    proxyReq.on('error', (error) => {
      console.error(`[Proxy Error] http.request failed: ${error.message}`);
      sendFallback(res, error.message);
    });

    proxyReq.on('timeout', () => {
      proxyReq.destroy();
      sendFallback(res, "Timeout");
    });

    proxyReq.end();
  });

  app.post("/api/pathway/ai_answer", (req: Request, res: Response) => {
    const body = JSON.stringify(req.body);
    const options = {
      hostname: '127.0.0.1',
      port: 8000,
      path: '/v1/pw_ai_answer',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body)
      },
      timeout: 5000
    };

    const proxyReq = http.request(options, (proxyRes) => {
      let data = '';
      proxyRes.on('data', (chunk) => { data += chunk; });
      proxyRes.on('end', () => {
        try {
          res.json(JSON.parse(data));
        } catch (e) {
          res.status(500).json({ error: "Failed to parse Pathway response" });
        }
      });
    });

    proxyReq.on('error', (error) => {
      res.status(500).json({ error: "Pathway AI endpoint unreachable" });
    });

    proxyReq.write(body);
    proxyReq.end();
  });

  function sendFallback(res: Response, errorMsg: string) {
    res.json({
      soilMoisture: 35.5,
      temperature: 24.2,
      humidity: 45.0,
      irrigation_needed: true,
      efficiency_score: 85,
      stress_index: 60.7,
      timestamp: Date.now(),
      status: "fallback_mode",
      error_detail: errorMsg
    });
  }

  // 3. Vite middleware for development
  // if (process.env.NODE_ENV !== "production") {
  //   const vite = await createViteServer({
  //     server: { middlewareMode: true },
  //     appType: "spa",
  //   });
  //   app.use(vite.middlewares);
  // } else {
  //   app.use(express.static(path.join(process.cwd(), "dist")));
  //   app.get("*", (req: Request, res: Response) => {
  //     res.sendFile(path.join(process.cwd(), "dist", "index.html"));
  //   });
  // }
// DEV MODE VITE INTEGRATION
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });

    app.use(vite.middlewares);

    app.use(async (req, res, next) => {
  try {
    if (req.method !== "GET") return next();
    if (req.path.startsWith("/api")) return next();

    const url = req.originalUrl;

    let template = await fs.promises.readFile(
      path.resolve(process.cwd(), "index.html"),
      "utf-8"
    );

    template = await vite.transformIndexHtml(url, template);

    res.status(200).set({ "Content-Type": "text/html" }).end(template);
  } catch (e) {
    next(e);
  }
});
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AgroFlow Full-Stack Server running on http://localhost:${PORT}`);
  });
}

startServer();

