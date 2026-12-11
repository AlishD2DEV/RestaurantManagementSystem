import "dotenv/config";
import express, { NextFunction, Request, Response } from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";
import { trimBody } from "./middlewares/trimBody";
import appRoutes from "./router";
import { prismaMain } from "./lib/prismaClient";

import { seedDefaultAdmin } from "./dev/seed-default-admin";
import { syncKnowledge } from "./modules/chatbot/knowledge";
import { ErrorHandler } from "./utils/error";
import { ResponseHandler } from "./utils/response";
import morgan from "morgan";
import { ensureUploadDirs, uploadsDir } from "./lib/upload";

const app = express();

// Serving mode: when FRONTEND_DIST is set this server also serves the built
// React app. Everything is then same-origin (no CORS, cookies just work).
const frontendDist = process.env.FRONTEND_DIST;
const desktopMode = Boolean(frontendDist);

app.use(
  helmet(
    desktopMode
      ? {
          contentSecurityPolicy: {
            useDefaults: false,
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'", "'wasm-unsafe-eval'"],
              styleSrc: ["'self'", "'unsafe-inline'"],
              imgSrc: ["'self'", "data:", "blob:"],
              fontSrc: ["'self'", "data:"],
              connectSrc: ["'self'"],
              workerSrc: ["'self'", "blob:"],
              objectSrc: ["'none'"],
              frameAncestors: ["'none'"],
            },
          },
        }
      : undefined,
  ),
);
app.use(morgan(desktopMode ? "combined" : "dev"));

const allowedOrigins = (process.env.CORS_ORIGINS ?? "http://localhost:5173")
  .split(",")
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      // allow non-browser clients (curl, Postman) that send no Origin
      if (!origin || allowedOrigins.includes(origin))
        return callback(null, true);
      return callback(new Error(`CORS: origin ${origin} not allowed`));
    },
    credentials: true,
  }),
);
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.locals.requestId = randomUUID();
  res.setHeader("X-Request-Id", res.locals.requestId);
  next();
});
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get("/healthz", (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.use("/api", [trimBody], appRoutes);

// Product images. Files are named by a random UUID and never change, so the
// browser can cache them for a long time.
ensureUploadDirs();
app.use(
  "/uploads",
  express.static(uploadsDir, {
    maxAge: "30d",
    immutable: true,
    index: false,
    setHeaders: (res) => {
      // helmet defaults to same-origin; `vite dev` loads these from :5173.
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
  }),
);

if (frontendDist) {
  const indexHtml = path.join(frontendDist, "index.html");
  if (!fs.existsSync(indexHtml)) {
    throw new Error(`FRONTEND_DIST has no index.html: ${frontendDist}`);
  }
  app.use(express.static(frontendDist));
  // SPA fallback so react-router's BrowserRouter deep links / refresh work
  app.get(/^\/(?!api\/|uploads\/).*/, (_req: Request, res: Response) => {
    res.sendFile(indexHtml);
  });
}

// 404
app.use((_req: Request, res: Response) => ResponseHandler.notfound({ res }));

// Global error handler (malformed JSON, anything uncaught)
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (
    (err as { status?: number })?.status === 400 &&
    err instanceof SyntaxError
  )
    return ResponseHandler.error({
      res,
      code: 400,
      message: "Malformed JSON body",
      error: null,
    });
  return ErrorHandler.handleError(res, err);
});

async function main() {
  try {
    await prismaMain.$connect();
    console.log("Database connected");
    await seedDefaultAdmin();

    // Refresh the chatbot's help knowledge base (hash-based, cheap when the
    // markdown files haven't changed). Never blocks startup on failure.
    syncKnowledge()
      .then((result) => {
        if (result.upserted || result.removed)
          console.log(
            `Chat knowledge synced: ${result.upserted} upserted, ${result.removed} removed`,
          );
      })
      .catch((error) => console.warn("Chat knowledge sync failed:", error));

    const port = Number(process.env.PORT) || 8000;
    const host = process.env.HOST; // 127.0.0.1 by default (never expose the POS to the LAN)
    const onListening = () => {
      console.log(`Server is running at PORT:${port}`);
      process.send?.({ type: "ready", port });
    };
    const server = host
      ? app.listen(port, host, onListening)
      : app.listen(port, onListening);

    let closing = false;
    const shutdown = async () => {
      if (closing) return;
      closing = true;
      server.close();
      try {
        await prismaMain.$disconnect();
      } finally {
        process.exit(0);
      }
    };
    process.on("SIGTERM", shutdown);
    process.on("SIGINT", shutdown);
  } catch (error) {
    console.error("Startup failed:", error);
    process.send?.({
      type: "error",
      message: String((error as Error)?.message ?? error),
    });
    process.exit(1);
  }
}

main();
