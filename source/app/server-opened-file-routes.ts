import { LAST_OPENED_FILE } from "./server-paths.ts";
import { writeFileByRename } from "./server-save.ts";
import { registerFileChangeReporter } from "./server-watch.ts";
import { getDeviceHeaders, readMountTable } from "./network-device.ts";

type RouteHandler = (req: Request, url: URL) => Promise<Response>;

// let openedFilePath = null; // one path for every tab: a second tab's Open File redirected the first tab's saves
// Paths the server itself got from the native Open File dialog or the last-opened file. A page may only name a path in this set.
// const allowedOpenedPaths = new Set();
// const allowedOpenedPaths = new Set<string>();
class AllowedOpenedPaths {
    private static instance: AllowedOpenedPaths | undefined = undefined;
    private readonly paths = new Set<string>();

    private constructor() {}

    public static getInstance(): AllowedOpenedPaths {
        if (AllowedOpenedPaths.instance === undefined)
            AllowedOpenedPaths.instance = new AllowedOpenedPaths();
        return AllowedOpenedPaths.instance;
    }

    public add(path: string) {
        this.paths.add(path);
    }

    public contains(path: string): boolean {
        return this.paths.has(path);
    }
}

// function getRequestedOpenedPath(url) {
function getRequestedOpenedPath(url: URL) {
    const requestedPath = url.searchParams.get("path");
    if (requestedPath === null)
        return null;
    const isAllowedPath = AllowedOpenedPaths.getInstance().contains(requestedPath);
    if (!isAllowedPath)
        return null;
    return requestedPath;
}

async function spawnOpenFileDialog() {
    const dialog = Bun.spawn(["osascript", "-e", 'POSIX path of (choose file with prompt "Open diagram")'], { stdout: "pipe", stderr: "pipe" });
    const [stdout, stderr, exitCode] = await Promise.all([new Response(dialog.stdout).text(), new Response(dialog.stderr).text(), dialog.exited]);
    return { stdout, stderr, exitCode };
}

function createOpenFileDialogFailureResponse(stderr: string): Response {
    const userCanceled = stderr.includes("-128");
    if (userCanceled)
        return new Response(null, { status: 204 });
    throw new Error(stderr);
}

// openedFilePath = path;
// await Bun.write(LAST_OPENED_FILE, JSON.stringify({ path }));
// const temporaryPath = `${LAST_OPENED_FILE}.${crypto.randomUUID()}.tmp`;
// await Bun.write(temporaryPath, JSON.stringify({ path }));
// renameSync(temporaryPath, LAST_OPENED_FILE);
async function openFileFromDialog(): Promise<Response> {
    const dialog = await spawnOpenFileDialog();
    if (dialog.exitCode !== 0)
        return createOpenFileDialogFailureResponse(dialog.stderr);
    const path = dialog.stdout.trim();
    AllowedOpenedPaths.getInstance().add(path);
    await writeFileByRename(LAST_OPENED_FILE, JSON.stringify({ path }));
    return Response.json({ path, text: await Bun.file(path).text() });
}

// const saved = await lastOpened.json();
// const saved: { name?: string; path: string } = await lastOpened.json();
// openedFilePath = saved.path;
// if (!(await Bun.file(saved.path).exists())) return new Response(null, { status: 204 });
// exists() keeps the size of the file it saw; a new file object reads the full file that is there now.
// The page shows "Open a file" for a file that is gone.
async function readLastOpenedFile(): Promise<Response> {
    const lastOpenedExists = await Bun.file(LAST_OPENED_FILE).exists();
    if (!lastOpenedExists)
        return new Response(null, { status: 204 });
    const saved: { name?: string; path: string } = await Bun.file(LAST_OPENED_FILE).json();
    if (saved.name)
        return Response.json(saved);
    AllowedOpenedPaths.getInstance().add(saved.path);
    const savedFileExists = await Bun.file(saved.path).exists();
    if (!savedFileExists)
        return new Response("Not found", { status: 404 });
    return Response.json({ path: saved.path, text: await Bun.file(saved.path).text() });
}

// return new Response(Bun.file(openedFilePath));
async function readOpenedFile(_req: Request, url: URL): Promise<Response> {
    const openedFilePath = getRequestedOpenedPath(url);
    if (openedFilePath === null)
        return new Response("No file opened", { status: 400 });
    const openedFileExists = await Bun.file(openedFilePath).exists();
    if (!openedFileExists)
        return new Response("Not found", { status: 404 });
    return new Response(Bun.file(openedFilePath));
}

// let watcher;
// let watcher: FSWatcher;
// const stream = new ReadableStream({
// watcher = watch(openedFilePath, () => {
// watcher.close();
function createOpenedFileChangeStream(openedFilePath: string) {
    let stopWatching: (() => void) | undefined = undefined;
    return new ReadableStream<Uint8Array>({
        start(controller) {
            controller.enqueue(new TextEncoder().encode(":ok\n\n"));
            function pushChange() {
                controller.enqueue(new TextEncoder().encode("data: changed\n\n"));
            }
            stopWatching = registerFileChangeReporter(openedFilePath, pushChange);
        },
        cancel() {
            stopWatching!();
        },
    });
}

async function openOpenedFileWatch(_req: Request, url: URL): Promise<Response> {
    const openedFilePath = getRequestedOpenedPath(url);
    if (openedFilePath === null)
        return new Response("No file opened", { status: 400 });
    const headers = { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" };
    return new Response(createOpenedFileChangeStream(openedFilePath), { headers });
}

// await Bun.write(openedFilePath, await req.text());
// return new Response("OK");
async function writeOpenedFile(req: Request, url: URL): Promise<Response> {
    const openedFilePath = getRequestedOpenedPath(url);
    if (openedFilePath === null)
        return new Response("No file opened", { status: 400 });
    await writeFileByRename(openedFilePath, await req.text());
    return new Response("OK", { headers: await getDeviceHeaders(openedFilePath, readMountTable()) });
}

function getOpenedFileRouteHandlers(): Map<string, RouteHandler> {
    return new Map<string, RouteHandler>([
        ["GET /api/open-file", openFileFromDialog],
        ["GET /api/last-opened", readLastOpenedFile],
        ["GET /api/opened-file", readOpenedFile],
        ["GET /api/watch-opened", openOpenedFileWatch],
        ["PUT /api/open-file", writeOpenedFile],
    ]);
}

export async function dispatchOpenedFileRoutes(req: Request, url: URL): Promise<Response | undefined> {
    const routeKey = `${req.method} ${url.pathname}`;
    const routeHandler = getOpenedFileRouteHandlers().get(routeKey);
    if (routeHandler === undefined)
        return undefined;
    return routeHandler(req, url);
}
