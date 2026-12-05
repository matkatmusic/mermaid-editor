import { resolve } from "node:path";

// const EDITOR_DIR = import.meta.dir;
export const EDITOR_DIR = import.meta.dirname;
export const DIAGRAMS_DIR = process.env.DIAGRAMS_DIR ?? resolve(EDITOR_DIR, "..", "..", "..", "diagrams");
export const LAST_OPENED_FILE = process.env.LAST_OPENED_FILE ?? resolve(EDITOR_DIR, "..", "..", ".last-opened.json");
export const VIEWER_BUNDLE_PATH = process.env.VIEWER_BUNDLE_PATH ?? resolve(EDITOR_DIR, "viewer.js");
