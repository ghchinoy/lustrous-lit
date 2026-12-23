// Minimal zero-dependency static file server (used to serve storybook-static for visual and a11y tests).
import { createReadStream, realpathSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
};

function resolveRealRoot(dir) {
  try {
    return realpathSync(dir);
  } catch {
    return null;
  }
}

function isWithinRoot(targetPath, realRoot) {
  const rootPrefix = realRoot.endsWith(sep) ? realRoot : realRoot + sep;
  return targetPath === realRoot || targetPath.startsWith(rootPrefix);
}

export function createStaticServer(rootDir) {
  const root = resolve(rootDir);
  let realRoot = resolveRealRoot(root);

  return createServer((req, res) => {
    let decodedPath;
    try {
      const { pathname } = new URL(req.url ?? "/", "http://x");
      decodedPath = decodeURIComponent(pathname);
    } catch (err) {
      if (err instanceof URIError || err instanceof TypeError) {
        res.writeHead(400).end("bad request");
        return;
      }
      res.writeHead(500).end("internal server error");
      return;
    }

    if (decodedPath.includes("\0")) {
      res.writeHead(400).end("bad request");
      return;
    }

    const currentRealRoot = realRoot ?? (realRoot = resolveRealRoot(root));
    if (!currentRealRoot) {
      res.writeHead(404).end("not found");
      return;
    }

    const candidate = join(currentRealRoot, decodedPath);
    if (!isWithinRoot(candidate, currentRealRoot)) {
      res.writeHead(403).end("forbidden");
      return;
    }

    let realFile;
    try {
      realFile = realpathSync(candidate);
    } catch {
      res.writeHead(404).end("not found");
      return;
    }

    if (!isWithinRoot(realFile, currentRealRoot)) {
      res.writeHead(403).end("forbidden");
      return;
    }

    try {
      if (statSync(realFile).isDirectory()) {
        realFile = realpathSync(join(realFile, "index.html"));
        if (!isWithinRoot(realFile, currentRealRoot)) {
          res.writeHead(403).end("forbidden");
          return;
        }
      }
      if (!statSync(realFile).isFile()) {
        res.writeHead(404).end("not found");
        return;
      }
    } catch {
      res.writeHead(404).end("not found");
      return;
    }

    const stream = createReadStream(realFile);
    stream.on("error", () => {
      if (!res.headersSent) {
        res.writeHead(500).end("internal server error");
      } else {
        res.destroy();
      }
    });
    res.on("close", () => {
      if (!res.writableEnded) stream.destroy();
    });
    stream.once("open", () => {
      res.writeHead(200, { "content-type": types[extname(realFile)] ?? "application/octet-stream" });
      stream.pipe(res);
    });
  });
}

function isMainModule() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMainModule()) {
  const root = resolve(process.argv[2] ?? "storybook-static");
  const port = Number(process.argv[3] ?? 6007);
  const server = createStaticServer(root);
  server.listen(port, "127.0.0.1", () => {
    const addr = server.address();
    const actualPort = typeof addr === "object" && addr ? addr.port : port;
    console.log(`serving ${root} on http://127.0.0.1:${actualPort}`);
  });
}
