import { resolve } from "node:path";

export function getEditorDir(): string {
    return import.meta.dirname;
}

export function getDiagramsDir(): string {
    return process.env.DIAGRAMS_DIR ?? resolve(getEditorDir(), "..", "..", "..", "diagrams");
}

export function getLastOpenedFile(): string {
    return process.env.LAST_OPENED_FILE ?? resolve(getEditorDir(), "..", "..", ".last-opened.json");
}

export function getViewerBundlePath(): string {
    return process.env.VIEWER_BUNDLE_PATH ?? resolve(getEditorDir(), "viewer.js");
}
