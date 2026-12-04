// import { watch } from "node:fs";
// import { watch, type FSWatcher } from "node:fs";
// import { renameSync, watch, type FSWatcher } from "node:fs";
// import { renameSync, statSync } from "node:fs";
// import { accessSync, chmodSync, constants, lstatSync, readlinkSync, realpathSync, renameSync, statSync } from "node:fs";
import { accessSync, chmodSync, constants, lstatSync, readFileSync, readlinkSync, realpathSync, renameSync, statSync } from "node:fs";
// import { resolve } from "node:path";
import { dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { getDeviceHeaders, readMountTable } from "./network-device.ts";
import { patchMermaidScript } from "./mermaid-script.ts";

// export function isValidName(name) {
export function isValidName(name: string) {
  return /^[a-zA-Z0-9_-]+\.mmd$/.test(name);
}

// const EDITOR_DIR = import.meta.dir;
const EDITOR_DIR = import.meta.dirname;
const DIAGRAMS_DIR = process.env.DIAGRAMS_DIR ?? resolve(EDITOR_DIR, "..", "..", "..", "diagrams");
const LAST_OPENED_FILE = process.env.LAST_OPENED_FILE ?? resolve(EDITOR_DIR, "..", "..", ".last-opened.json");
const VIEWER_BUNDLE_PATH = process.env.VIEWER_BUNDLE_PATH ?? resolve(EDITOR_DIR, "viewer.js");

const portFlagIndex = process.argv.indexOf("--port");
const PORT = portFlagIndex === -1 ? 0 : Number(process.argv[portFlagIndex + 1]);
const hostnameFlagIndex = process.argv.indexOf("--hostname");
const HOSTNAME = hostnameFlagIndex === -1 ? "0.0.0.0" : process.argv[hostnameFlagIndex + 1];

// let openedFilePath = null; // one path for every tab: a second tab's Open File redirected the first tab's saves
// Paths the server itself got from the native Open File dialog or the last-opened file. A page may only name a path in this set.
// const allowedOpenedPaths = new Set();
const allowedOpenedPaths = new Set<string>();

// function getRequestedOpenedPath(url) {
function getRequestedOpenedPath(url: URL) {
  const requestedPath = url.searchParams.get("path");
  if (requestedPath === null) return null;
  if (!allowedOpenedPaths.has(requestedPath)) return null;
  return requestedPath;
}

const WATCH_POLL_MILLISECONDS = 100;

// fs.watch drops a waiting change when another watch starts or closes, so compare the file facts on a timer.
function watchFileChanges(path: string, reportChange: () => void) {
    // let lastFacts = statSync(path);
    // undefined: the file is missing, and that is already reported.
    let lastFacts: ReturnType<typeof statSync> | undefined = statSync(path);
    function reportNewFacts() {
        const facts = statSync(path, { throwIfNoEntry: false });
        // An editor that saves by rename can leave the file missing for a moment.
        // if (!facts)
        //     return;
        if (!facts) {
            if (lastFacts) {
                lastFacts = undefined;
                reportChange();
            }
            return;
        }
        if (!lastFacts) {
            lastFacts = facts;
            reportChange();
            return;
        }
        const isSameWriteTime = facts.mtimeMs === lastFacts.mtimeMs;
        const isSameSize = facts.size === lastFacts.size;
        const isSameFile = facts.ino === lastFacts.ino;
        const isUnchanged = isSameWriteTime && isSameSize && isSameFile;
        if (isUnchanged)
            return;
        lastFacts = facts;
        reportChange();
    }
    const timer = setInterval(reportNewFacts, WATCH_POLL_MILLISECONDS);
    return () => clearInterval(timer);
}

// A save through a link writes the target, also when the target is missing.
function findLinkTarget(path: string): string {
    const facts = lstatSync(path, { throwIfNoEntry: false });
    if (!facts)
        return path;
    if (!facts.isSymbolicLink())
        return path;
    return findLinkTarget(resolve(realpathSync(dirname(path)), readlinkSync(path)));
}

// A copy keeps the extra file data (for example Finder tags) and the creation date. Bun and node have no call for that.
async function copyFileWithItsExtraData(fromPath: string, toPath: string) {
    const copy = Bun.spawn(["/bin/cp", "-cp", fromPath, toPath], { stdout: "ignore", stderr: "pipe" });
    const [errorText, exitCode] = await Promise.all([new Response(copy.stderr).text(), copy.exited]);
    if (exitCode !== 0)
        throw new Error(errorText);
}

const latestSaveByPath = new Map<string, Promise<void>>();

// A rename of a file during its copy makes cp fail, so the saves of one file run one after the other.
// ponytail: this orders one server process only; a rename by another program or server can still make cp fail.
export async function writeFileByRename(path: string, text: string) {
    const targetPath = findLinkTarget(path);
    const earlierSave = latestSaveByPath.get(targetPath);
    const save = Promise.allSettled([earlierSave]).then(() => replaceFileByRename(targetPath, text));
    latestSaveByPath.set(targetPath, save);
    await save;
}

// A reader must never get a half file: write a new file next to the target, then rename it into place.
// async function writeFileByRename(path: string, text: string) {
async function replaceFileByRename(targetPath: string, text: string) {
    // const targetPath = findLinkTarget(path);
    const targetFacts = statSync(targetPath, { throwIfNoEntry: false });
    // A rename also replaces a read-only file, so refuse that here.
    if (targetFacts)
        accessSync(targetPath, constants.W_OK);
    const temporaryPath = `${targetPath}.${crypto.randomUUID()}.tmp`;
    if (targetFacts) {
        if (process.platform === "darwin")
            await copyFileWithItsExtraData(targetPath, temporaryPath);
    }
    await Bun.write(temporaryPath, text);
    if (targetFacts)
        chmodSync(temporaryPath, targetFacts.mode & 0o7777);
    renameSync(temporaryPath, targetPath);
}

// stdout is ignored: the first server output must be the 'Mermaid viewer running at' line.
// export function buildViewerBundle() {
// export function buildViewerBundle(bundlePath: string = resolve(EDITOR_DIR, "viewer.js")) {
export function buildViewerBundle(bundlePath: string = VIEWER_BUNDLE_PATH) {
    // const build = spawnSync("bun", ["build", "viewer.ts", "--outfile", "viewer.js"], { cwd: EDITOR_DIR, stdio: ["ignore", "ignore", "inherit"] });
    // const build = spawnSync("bun", ["build", "viewer.ts", "--format=iife", "--outfile", "viewer.js"], { cwd: EDITOR_DIR, stdio: ["ignore", "ignore", "inherit"] });
    // const build = spawnSync("bun", ["build", "viewer.ts", "--format=iife", "--outfile", bundlePath], { cwd: EDITOR_DIR, stdio: ["ignore", "ignore", "inherit"] });
    // Other servers serve the bundle while it is built: build a file of this process, then rename it into place.
    const temporaryPath = `${bundlePath}.${process.pid}.tmp`;
    const build = spawnSync("bun", ["build", "viewer.ts", "--format=iife", "--outfile", temporaryPath], { cwd: EDITOR_DIR, stdio: ["ignore", "ignore", "inherit"] });
    if (build.status !== 0)
        throw new Error("viewer.js build failed");
    renameSync(temporaryPath, bundlePath);
}
if (import.meta.main)
    buildViewerBundle();

// The library file stays as installed; the change is made here, so a version that no longer matches stops the start.
const MERMAID_LIBRARY_PATH = resolve(EDITOR_DIR, "..", "..", "node_modules/mermaid/dist/mermaid.min.js");
const mermaidScript = import.meta.main ? patchMermaidScript(readFileSync(MERMAID_LIBRARY_PATH, "utf8")) : "";

const server = import.meta.main && Bun.serve({
  port: PORT,
  hostname: HOSTNAME,
  idleTimeout: 0,
  // async fetch(req) {
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);

    if (url.pathname === "/") {
      // return new Response(Bun.file(resolve(EDITOR_DIR, "index.html")), { headers: { "Cache-Control": "no-cache" } });
      return new Response('<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Mermaid Viewer</title><script src="/mermaid.min.js"></script></head><body class="dark"><script src="viewer.js"></script></body></html>', { headers: { 'Content-Type': 'text/html; charset=utf-8', "Cache-Control": "no-cache" } });
    }

    if (url.pathname === "/viewer.js") {
      // return new Response(Bun.file(resolve(EDITOR_DIR, "viewer.js")), { headers: { "Content-Type": "text/javascript", "Cache-Control": "no-cache" } });
      return new Response(Bun.file(VIEWER_BUNDLE_PATH), { headers: { "Content-Type": "text/javascript", "Cache-Control": "no-cache" } });
    }

    if (url.pathname === "/mermaid.min.js") {
      // return new Response(Bun.file(resolve(EDITOR_DIR, "..", "..", "node_modules/mermaid/dist/mermaid.min.js")), { headers: { "Content-Type": "text/javascript" } });
      return new Response(mermaidScript, { headers: { "Content-Type": "text/javascript", "Cache-Control": "no-cache" } });
    }

    if (url.pathname === "/api/diagrams" && req.method === "GET") {
      const glob = new Bun.Glob("*.mmd");
      const names = await Array.fromAsync(glob.scan({ cwd: DIAGRAMS_DIR }));
      return Response.json(names.sort());
    }

    const match = url.pathname.match(/^\/api\/diagrams\/([^/]+)$/);
    if (match) {
      const name = match[1];
      if (!isValidName(name)) {
        return new Response("Invalid diagram name", { status: 400 });
      }
      const file = Bun.file(resolve(DIAGRAMS_DIR, name));

      if (req.method === "GET") {
        if (!(await file.exists())) return new Response("Not found", { status: 404 });
        // await Bun.write(LAST_OPENED_FILE, JSON.stringify({ name }));
        // Pages read this file while it is written: write a new file, then rename it into place.
        // const temporaryPath = `${LAST_OPENED_FILE}.${crypto.randomUUID()}.tmp`;
        // await Bun.write(temporaryPath, JSON.stringify({ name }));
        // renameSync(temporaryPath, LAST_OPENED_FILE);
        await writeFileByRename(LAST_OPENED_FILE, JSON.stringify({ name }));
        // return new Response(file, { headers: { "X-Diagram-Path": resolve(DIAGRAMS_DIR, name) } });
        // A new file object: exists() keeps the old size, and a save during the write above can make the file longer.
        return new Response(Bun.file(resolve(DIAGRAMS_DIR, name)), { headers: { "X-Diagram-Path": resolve(DIAGRAMS_DIR, name) } });
      }

      if (req.method === "PUT") {
        const text = await req.text();
        // await Bun.write(resolve(DIAGRAMS_DIR, name), text);
        await writeFileByRename(resolve(DIAGRAMS_DIR, name), text);
        return new Response("OK");
      }
    }

    const watchMatch = url.pathname.match(/^\/api\/watch\/([^/]+)$/);
    if (watchMatch && req.method === "GET") {
      const name = watchMatch[1];
      if (!isValidName(name)) {
        return new Response("Invalid diagram name", { status: 400 });
      }
      const encoder = new TextEncoder();
      // let watcher;
      // let watcher: FSWatcher;
      let stopWatching: () => void;
      // const stream = new ReadableStream({
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(encoder.encode(":ok\n\n"));
          // watcher = watch(resolve(DIAGRAMS_DIR, name), () => {
          stopWatching = watchFileChanges(resolve(DIAGRAMS_DIR, name), () => {
            controller.enqueue(encoder.encode("data: changed\n\n"));
          });
        },
        cancel() {
          // watcher.close();
          stopWatching();
        },
      });
      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
        },
      });
    }

    if (url.pathname === "/api/open-file" && req.method === "GET") {
      const dialog = Bun.spawn(["osascript", "-e", 'POSIX path of (choose file with prompt "Open diagram")'], { stdout: "pipe", stderr: "pipe" });
      const [stdout, stderr, exitCode] = await Promise.all([new Response(dialog.stdout).text(), new Response(dialog.stderr).text(), dialog.exited]);
      if (exitCode !== 0) {
        const userCanceled = stderr.includes("-128");
        if (userCanceled) return new Response(null, { status: 204 });
        throw new Error(stderr);
      }
      const path = stdout.trim();
      // openedFilePath = path;
      allowedOpenedPaths.add(path);
      // await Bun.write(LAST_OPENED_FILE, JSON.stringify({ path }));
      // const temporaryPath = `${LAST_OPENED_FILE}.${crypto.randomUUID()}.tmp`;
      // await Bun.write(temporaryPath, JSON.stringify({ path }));
      // renameSync(temporaryPath, LAST_OPENED_FILE);
      await writeFileByRename(LAST_OPENED_FILE, JSON.stringify({ path }));
      return Response.json({ path, text: await Bun.file(path).text() });
    }

    if (url.pathname === "/api/last-opened" && req.method === "GET") {
      const lastOpened = Bun.file(LAST_OPENED_FILE);
      if (!(await lastOpened.exists())) return new Response(null, { status: 204 });
      // const saved = await lastOpened.json();
      // const saved: { name?: string; path: string } = await lastOpened.json();
      // exists() keeps the size of the file it saw; a new file object reads the full file that is there now.
      const saved: { name?: string; path: string } = await Bun.file(LAST_OPENED_FILE).json();
      if (saved.name) return Response.json(saved);
      // openedFilePath = saved.path;
      allowedOpenedPaths.add(saved.path);
      // if (!(await Bun.file(saved.path).exists())) return new Response(null, { status: 204 });
      // The page shows "Open a file" for a file that is gone.
      if (!(await Bun.file(saved.path).exists())) return new Response("Not found", { status: 404 });
      return Response.json({ path: saved.path, text: await Bun.file(saved.path).text() });
    }

    if (url.pathname === "/api/opened-file" && req.method === "GET") {
      const openedFilePath = getRequestedOpenedPath(url);
      if (openedFilePath === null) return new Response("No file opened", { status: 400 });
      // return new Response(Bun.file(openedFilePath));
      if (!(await Bun.file(openedFilePath).exists())) return new Response("Not found", { status: 404 });
      return new Response(Bun.file(openedFilePath));
    }

    if (url.pathname === "/api/watch-opened" && req.method === "GET") {
      const openedFilePath = getRequestedOpenedPath(url);
      if (openedFilePath === null) return new Response("No file opened", { status: 400 });
      const encoder = new TextEncoder();
      // let watcher;
      // let watcher: FSWatcher;
      let stopWatching: () => void;
      // const stream = new ReadableStream({
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(encoder.encode(":ok\n\n"));
          // watcher = watch(openedFilePath, () => {
          stopWatching = watchFileChanges(openedFilePath, () => {
            controller.enqueue(encoder.encode("data: changed\n\n"));
          });
        },
        cancel() {
          // watcher.close();
          stopWatching();
        },
      });
      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
        },
      });
    }

    if (url.pathname === "/api/open-file" && req.method === "PUT") {
      const openedFilePath = getRequestedOpenedPath(url);
      if (openedFilePath === null) return new Response("No file opened", { status: 400 });
      // await Bun.write(openedFilePath, await req.text());
      await writeFileByRename(openedFilePath, await req.text());
      // return new Response("OK");
      return new Response("OK", { headers: await getDeviceHeaders(openedFilePath, readMountTable()) });
    }

    return new Response("Not found", { status: 404 });
  },
});

// Chrome's file dialogs need a secure page; localhost counts as secure, 0.0.0.0 does not.
const shownHostname = HOSTNAME === "0.0.0.0" ? "localhost" : HOSTNAME;
// if (import.meta.main) console.log(`Mermaid viewer running at http://${shownHostname}:${server.port}`);
if (server) console.log(`Mermaid viewer running at http://${shownHostname}:${server.port}`);
