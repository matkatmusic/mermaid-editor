import { resolve } from "node:path";

// const EDITOR_DIR = import.meta.dir;
// export const EDITOR_DIR = import.meta.dirname;
export function getEditorDir(): string {
    return import.meta.dirname;
}

// export const DIAGRAMS_DIR = process.env.DIAGRAMS_DIR ?? resolve(EDITOR_DIR, "..", "..", "..", "diagrams");
export function getDiagramsDir(): string {
    return process.env.DIAGRAMS_DIR ?? resolve(getEditorDir(), "..", "..", "..", "diagrams");
}

// export const LAST_OPENED_FILE = process.env.LAST_OPENED_FILE ?? resolve(EDITOR_DIR, "..", "..", ".last-opened.json");
export function getLastOpenedFile(): string {
    return process.env.LAST_OPENED_FILE ?? resolve(getEditorDir(), "..", "..", ".last-opened.json");
}

// export const VIEWER_BUNDLE_PATH = process.env.VIEWER_BUNDLE_PATH ?? resolve(EDITOR_DIR, "viewer.js");
export function getViewerBundlePath(): string {
    return process.env.VIEWER_BUNDLE_PATH ?? resolve(getEditorDir(), "viewer.js");
}
