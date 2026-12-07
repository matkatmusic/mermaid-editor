import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { replaceMermaidSettingsReader } from "./mermaidScript.ts";
import { buildViewerBundle } from "./serverBuild.ts";
import { dispatchDiagramRoutes } from "./serverDiagramRoutes.ts";
import { dispatchOpenedFileRoutes } from "./serverOpenedFileRoutes.ts";
// import { EDITOR_DIR, VIEWER_BUNDLE_PATH } from "./serverPaths.ts";
import { getEditorDir, getViewerBundlePath } from "./serverPaths.ts";

function getFlagValue(flagName: string, defaultValue: string): string {
    const flagIndex = process.argv.indexOf(flagName);
    if (flagIndex === -1)
        return defaultValue;
    return process.argv[flagIndex + 1];
}

function getStaticResponse(pathname: string, mermaidScript: string): Response | null {
    if (pathname === "/") {
        // return new Response(Bun.file(resolve(EDITOR_DIR, "index.html")), { headers: { "Cache-Control": "no-cache" } });
        return new Response('<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Mermaid Viewer</title><script src="/mermaid.min.js"></script></head><body class="dark"><script src="viewer.js"></script></body></html>', { headers: { 'Content-Type': 'text/html; charset=utf-8', "Cache-Control": "no-cache" } });
    }

    if (pathname === "/viewer.js") {
        // return new Response(Bun.file(resolve(EDITOR_DIR, "viewer.js")), { headers: { "Content-Type": "text/javascript", "Cache-Control": "no-cache" } });
        const VIEWER_BUNDLE_PATH = getViewerBundlePath();
        return new Response(Bun.file(VIEWER_BUNDLE_PATH), { headers: { "Content-Type": "text/javascript", "Cache-Control": "no-cache" } });
    }

    if (pathname === "/mermaid.min.js") {
        // return new Response(Bun.file(resolve(EDITOR_DIR, "..", "..", "node_modules/mermaid/dist/mermaid.min.js")), { headers: { "Content-Type": "text/javascript" } });
        return new Response(mermaidScript, { headers: { "Content-Type": "text/javascript", "Cache-Control": "no-cache" } });
    }

    return null;
}

export async function dispatchRequest(req: Request, mermaidScript: string): Promise<Response> {
    const url = new URL(req.url);

    const staticResponse = getStaticResponse(url.pathname, mermaidScript);
    if (staticResponse)
        return staticResponse;

    const diagramResponse = await dispatchDiagramRoutes(req, url);
    if (diagramResponse)
        return diagramResponse;

    const openedFileResponse = await dispatchOpenedFileRoutes(req, url);
    if (openedFileResponse)
        return openedFileResponse;

    return new Response("Not found", { status: 404 });
}

function readPatchedMermaidScript(): string {
    // Patch the library text here; a version that no longer matches stops the start.
    const EDITOR_DIR = getEditorDir();
    const mermaidLibraryPath = resolve(EDITOR_DIR,"..", "..", "node_modules/mermaid/dist/mermaid.min.js");
    return replaceMermaidSettingsReader(readFileSync(mermaidLibraryPath, "utf8"));
}

function main(): void {
    buildViewerBundle();
    const mermaidScript = readPatchedMermaidScript();
    const hostname = getFlagValue("--hostname", "0.0.0.0");
    const server = Bun.serve({
        port: Number(getFlagValue("--port", "0")),
        hostname,
        idleTimeout: 0,
        // async fetch(req) {
        fetch: (req: Request): Promise<Response> => dispatchRequest(req, mermaidScript),
    });
    // Chrome's file dialogs need a secure page; localhost counts as secure, 0.0.0.0 does not.
    const shownHostname = hostname === "0.0.0.0" ? "localhost" : hostname;
    console.log(`Mermaid viewer running at http://${shownHostname}:${server.port}`);
}

if (import.meta.main) {
    main();
}
