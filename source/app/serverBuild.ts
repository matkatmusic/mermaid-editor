import { renameSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { getEditorDir, getViewerBundlePath } from "./serverPaths.ts";

// stdout is ignored: the first server output must be the 'Mermaid viewer running at' line.
export function buildViewerBundle(bundlePath: string = getViewerBundlePath()) {
    const EDITOR_DIR = getEditorDir();
    // Other servers serve the bundle during the build: build a private file, then rename it.
    const temporaryPath = `${bundlePath}.${process.pid}.tmp`;
    // The browser has no module object, so the build turns the main guard on.
    const build = spawnSync("bun", ["build", "viewer.ts", "--format=iife", "--define", "import.meta.main=true", "--outfile", temporaryPath], { cwd: EDITOR_DIR, stdio: ["ignore", "ignore", "inherit"] });
    if (build.status !== 0)
        throw new Error("viewer.js build failed");
    renameSync(temporaryPath, bundlePath);
}
