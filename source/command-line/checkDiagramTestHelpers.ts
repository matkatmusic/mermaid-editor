import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function getCheckDiagramScriptPath(): string {
    return join(import.meta.dirname, "checkDiagram.ts");
}

// check-diagram-chrome.test.ts still imports `cli`: remove this line after that file calls getCheckDiagramScriptPath().
// export const cli = getCheckDiagramScriptPath();

export function executeCheckDiagramOnSource(source: string) {
    const file = join(mkdtempSync(join(tmpdir(), "check-diagram-")), "test.mmd");
    writeFileSync(file, source);
    const result = spawnSync("bun", [getCheckDiagramScriptPath(), file], { encoding: "utf8" });
    return { file, status: result.status, stdout: result.stdout, stderr: result.stderr };
}
