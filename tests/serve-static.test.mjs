import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createConnection } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SCRIPT = resolve(ROOT, "scripts/serve-static.mjs");

const cleanups = [];

afterEach(async () => {
  while (cleanups.length > 0) {
    const fn = cleanups.pop();
    await fn();
  }
});

function startServer(rootDir, port = 0) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(process.execPath, [SCRIPT, rootDir, String(port)], {
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    let settled = false;

    const cleanup = () =>
      new Promise((done) => {
        if (child.exitCode !== null || child.killed) {
          done();
          return;
        }
        child.once("exit", () => done());
        child.kill("SIGTERM");
      });
    cleanups.push(cleanup);

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString("utf8");
      const match = stdout.match(/http:\/\/127\.0\.0\.1:(\d+)/);
      if (match && !settled) {
        settled = true;
        resolvePromise({
          child,
          port: Number(match[1]),
          baseUrl: `http://127.0.0.1:${match[1]}`,
        });
      }
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
    });

    child.once("exit", (code) => {
      if (!settled) {
        settled = true;
        rejectPromise(new Error(`serve-static exited early with code ${code}\nstdout: ${stdout}\nstderr: ${stderr}`));
      }
    });
  });
}

function sendRawRequest(port, rawRequest) {
  return new Promise((resolvePromise, rejectPromise) => {
    const socket = createConnection({ host: "127.0.0.1", port }, () => {
      socket.write(rawRequest);
    });
    let response = "";
    socket.on("data", (chunk) => {
      response += chunk.toString("utf8");
    });
    socket.on("end", () => resolvePromise(response));
    socket.on("error", rejectPromise);
  });
}

function makeTempWorkspace() {
  const base = mkdtempSync(join(tmpdir(), "lustrous-serve-static-"));
  cleanups.push(() => rmSync(base, { recursive: true, force: true }));
  return base;
}

describe("scripts/serve-static.mjs hardening", () => {
  it("serves valid files, directory index.html, and MIME types on 127.0.0.1", async () => {
    const base = makeTempWorkspace();
    const root = join(base, "site");
    mkdirSync(join(root, "sub"), { recursive: true });
    writeFileSync(join(root, "index.html"), "<h1>home</h1>");
    writeFileSync(join(root, "app.js"), "console.log('ok');");
    writeFileSync(join(root, "data.json"), '{"ok":true}');
    writeFileSync(join(root, "file.bin"), "raw");
    writeFileSync(join(root, "sub", "index.html"), "<h2>sub</h2>");

    const { baseUrl } = await startServer(root);

    const home = await fetch(`${baseUrl}/`);
    expect(home.status).toBe(200);
    expect(home.headers.get("content-type")).toBe("text/html");
    expect(await home.text()).toBe("<h1>home</h1>");

    const js = await fetch(`${baseUrl}/app.js?v=1`);
    expect(js.status).toBe(200);
    expect(js.headers.get("content-type")).toBe("text/javascript");
    expect(await js.text()).toBe("console.log('ok');");

    const json = await fetch(`${baseUrl}/data.json`);
    expect(json.status).toBe(200);
    expect(json.headers.get("content-type")).toBe("application/json");

    const bin = await fetch(`${baseUrl}/file.bin`);
    expect(bin.status).toBe(200);
    expect(bin.headers.get("content-type")).toBe("application/octet-stream");

    const sub = await fetch(`${baseUrl}/sub/`);
    expect(sub.status).toBe(200);
    expect(await sub.text()).toBe("<h2>sub</h2>");
  });

  it("returns 400 on malformed percent-encoding and null bytes without crashing the server", async () => {
    const base = makeTempWorkspace();
    const root = join(base, "site");
    mkdirSync(root, { recursive: true });
    writeFileSync(join(root, "index.html"), "ok");

    const { child, port, baseUrl } = await startServer(root);

    const malformed = await sendRawRequest(
      port,
      "GET /%E0%A4%A HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n",
    );
    expect(malformed).toMatch(/^HTTP\/1\.1 400 /);

    const nullByte = await sendRawRequest(
      port,
      "GET /index.html%00.js HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n",
    );
    expect(nullByte).toMatch(/^HTTP\/1\.1 400 /);

    // Server process must still be alive and serving valid requests
    expect(child.exitCode).toBeNull();
    const after = await fetch(`${baseUrl}/index.html`);
    expect(after.status).toBe(200);
    expect(await after.text()).toBe("ok");
  });

  it("blocks symlinks pointing outside root and encoded path traversal", async () => {
    const base = makeTempWorkspace();
    const root = join(base, "site");
    const outside = join(base, "outside");
    mkdirSync(join(root, "nested"), { recursive: true });
    mkdirSync(outside, { recursive: true });
    writeFileSync(join(outside, "canary.txt"), "CANARY_OUTSIDE_ROOT");
    symlinkSync(join(outside, "canary.txt"), join(root, "link.txt"));
    symlinkSync(join(outside, "canary.txt"), join(root, "nested", "index.html"));

    const { port, baseUrl } = await startServer(root);

    const symlinkRes = await fetch(`${baseUrl}/link.txt`);
    expect([403, 404]).toContain(symlinkRes.status);
    expect(await symlinkRes.text()).not.toContain("CANARY_OUTSIDE_ROOT");

    const indexSymlinkRes = await fetch(`${baseUrl}/nested/`);
    expect([403, 404]).toContain(indexSymlinkRes.status);
    expect(await indexSymlinkRes.text()).not.toContain("CANARY_OUTSIDE_ROOT");

    const traversalRaw = await sendRawRequest(
      port,
      "GET /%2e%2e/outside/canary.txt HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n",
    );
    expect(traversalRaw).toMatch(/^HTTP\/1\.1 (403|404) /);
    expect(traversalRaw).not.toContain("CANARY_OUTSIDE_ROOT");
  });

  it("handles a directory named index.html without crashing", async () => {
    const base = makeTempWorkspace();
    const root = join(base, "site");
    mkdirSync(join(root, "index.html"), { recursive: true });
    writeFileSync(join(root, "ok.txt"), "still alive");

    const { child, baseUrl } = await startServer(root);

    const dirIndex = await fetch(`${baseUrl}/`);
    expect(dirIndex.status).toBe(404);

    const directDir = await fetch(`${baseUrl}/index.html`);
    expect(directDir.status).toBe(404);

    expect(child.exitCode).toBeNull();
    const after = await fetch(`${baseUrl}/ok.txt`);
    expect(after.status).toBe(200);
    expect(await after.text()).toBe("still alive");
  });

  it("serves files inside a symlinked root directory and handles missing root cleanly", async () => {
    const base = makeTempWorkspace();
    const realDir = join(base, "real-site");
    const symlinkedRoot = join(base, "link-site");
    mkdirSync(realDir, { recursive: true });
    writeFileSync(join(realDir, "hello.txt"), "from symlinked root");
    symlinkSync(realDir, symlinkedRoot);

    const { baseUrl: symlinkUrl } = await startServer(symlinkedRoot);
    const res = await fetch(`${symlinkUrl}/hello.txt`);
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("from symlinked root");

    const missingRoot = join(base, "does-not-exist");
    const { child, baseUrl: missingUrl } = await startServer(missingRoot);
    const missingRes = await fetch(`${missingUrl}/index.html`);
    expect(missingRes.status).toBe(404);
    expect(child.exitCode).toBeNull();
  });
});
