import { resolve } from "node:path";
// import { DIAGRAMS_DIR, LAST_OPENED_FILE } from "./serverPaths.ts";
import { getDiagramsDir, getLastOpenedFile } from "./serverPaths.ts";
import { writeFileByRename } from "./serverSave.ts";
import { registerFileChangeReporter } from "./serverWatch.ts";

// export function isValidName(name) {
export function isValidName(name: string) {
    return /^[a-zA-Z0-9_-]+\.mmd$/.test(name);
}

async function listDiagramNames(): Promise<Response> {
    const DIAGRAMS_DIR = getDiagramsDir();
    const glob = new Bun.Glob("*.mmd");
    const names = await Array.fromAsync(glob.scan({ cwd: DIAGRAMS_DIR }));
    return Response.json(names.sort());
}

async function readDiagram(name: string): Promise<Response> {
    const DIAGRAMS_DIR = getDiagramsDir();
    const LAST_OPENED_FILE = getLastOpenedFile();
    const file = Bun.file(resolve(DIAGRAMS_DIR, name));
    const fileExists = await file.exists();
    if (!fileExists)
        return new Response("Not found", { status: 404 });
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

async function saveDiagram(req: Request, name: string): Promise<Response> {
    const DIAGRAMS_DIR = getDiagramsDir();
    const text = await req.text();
    // await Bun.write(resolve(DIAGRAMS_DIR, name), text);
    await writeFileByRename(resolve(DIAGRAMS_DIR, name), text);
    return new Response("OK");
}

async function dispatchDiagramItemRoute(req: Request, name: string): Promise<Response | undefined> {
    const nameIsValid = isValidName(name);
    if (!nameIsValid) {
        return new Response("Invalid diagram name", { status: 400 });
    }
    if (req.method === "GET") {
        return readDiagram(name);
    }
    if (req.method === "PUT") {
        return saveDiagram(req, name);
    }
}

function createDiagramChangeStream(name: string): ReadableStream<Uint8Array> {
    const DIAGRAMS_DIR = getDiagramsDir();
    const encoder = new TextEncoder();
    // let watcher;
    // let watcher: FSWatcher;
    let stopWatching: (() => void) | undefined = undefined;
    // const stream = new ReadableStream({
    return new ReadableStream<Uint8Array>({
        start(controller) {
            controller.enqueue(encoder.encode(":ok\n\n"));
            const emitChangedMessage = () => controller.enqueue(encoder.encode("data: changed\n\n"));
            // watcher = watch(resolve(DIAGRAMS_DIR, name), () => {
            stopWatching = registerFileChangeReporter(resolve(DIAGRAMS_DIR, name), emitChangedMessage);
        },
        cancel() {
            // watcher.close();
            stopWatching?.();
        },
    });
}

function createDiagramWatchResponse(name: string): Response {
    const nameIsValid = isValidName(name);
    if (!nameIsValid) {
        return new Response("Invalid diagram name", { status: 400 });
    }
    const stream = createDiagramChangeStream(name);
    return new Response(stream, {
        headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
        },
    });
}

async function dispatchDiagramListRoute(req: Request, url: URL): Promise<Response | undefined> {
    const isListPath = url.pathname === "/api/diagrams";
    if (isListPath) {
        if (req.method === "GET") {
            return listDiagramNames();
        }
    }
}

async function dispatchDiagramItemMatch(req: Request, url: URL): Promise<Response | undefined> {
    const itemPattern = /^\/api\/diagrams\/([^/]+)$/;
    const itemMatch = url.pathname.match(itemPattern);
    if (itemMatch) {
        return dispatchDiagramItemRoute(req, itemMatch[1]);
    }
}

function dispatchDiagramWatchRoute(req: Request, url: URL): Response | undefined {
    const watchPattern = /^\/api\/watch\/([^/]+)$/;
    const watchMatch = url.pathname.match(watchPattern);
    if (watchMatch) {
        if (req.method === "GET") {
            return createDiagramWatchResponse(watchMatch[1]);
        }
    }
}

export async function dispatchDiagramRoutes(req: Request, url: URL): Promise<Response | undefined> {
    const listResponse = await dispatchDiagramListRoute(req, url);
    if (listResponse) {
        return listResponse;
    }
    const itemResponse = await dispatchDiagramItemMatch(req, url);
    if (itemResponse) {
        return itemResponse;
    }
    return dispatchDiagramWatchRoute(req, url);
}
