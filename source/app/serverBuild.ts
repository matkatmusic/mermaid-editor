import { renameSync } from "node:fs";
import { spawnSync } from "node:child_process";
// import { EDITOR_DIR, VIEWER_BUNDLE_PATH } from "./serverPaths.ts";
import { getEditorDir, getViewerBundlePath } from "./serverPaths.ts";

// stdout is ignored: the first server output must be the 'Mermaid viewer running at' line.
// export function buildViewerBundle() {
// export function buildViewerBundle(bundlePath: string = resolve(EDITOR_DIR, "viewer.js")) {
// export function buildViewerBundle(bundlePath: string = VIEWER_BUNDLE_PATH) {
export function buildViewerBundle(bundlePath: string = getViewerBundlePath()) {
    const EDITOR_DIR = getEditorDir();
    // const build = spawnSync("bun", ["build", "viewer.ts", "--outfile", "viewer.js"], { cwd: EDITOR_DIR, stdio: ["ignore", "ignore", "inherit"] });
    // const build = spawnSync("bun", ["build", "viewer.ts", "--format=iife", "--outfile", "viewer.js"], { cwd: EDITOR_DIR, stdio: ["ignore", "ignore", "inherit"] });
    // const build = spawnSync("bun", ["build", "viewer.ts", "--format=iife", "--outfile", bundlePath], { cwd: EDITOR_DIR, stdio: ["ignore", "ignore", "inherit"] });
    // Other servers serve the bundle while it is built: build a file of this process, then rename it into place.
    const temporaryPath = `${bundlePath}.${process.pid}.tmp`;
    // const build = spawnSync("bun", ["build", "viewer.ts", "--format=iife", "--outfile", temporaryPath], { cwd: EDITOR_DIR, stdio: ["ignore", "ignore", "inherit"] });
    // The browser has no module object, so the build turns the main guard on.
    const build = spawnSync("bun", ["build", "viewer.ts", "--format=iife", "--define", "import.meta.main=true", "--outfile", temporaryPath], { cwd: EDITOR_DIR, stdio: ["ignore", "ignore", "inherit"] });
    if (build.status !== 0)
        throw new Error("viewer.js build failed");
    renameSync(temporaryPath, bundlePath);
}
