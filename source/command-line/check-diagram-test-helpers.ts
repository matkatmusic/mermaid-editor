import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const cli = join(import.meta.dirname, "check-diagram.ts");

export function executeCheckDiagramOnSource(source: string) {
    const file = join(mkdtempSync(join(tmpdir(), "check-diagram-")), "test.mmd");
    writeFileSync(file, source);
    const result = spawnSync("bun", [cli, file], { encoding: "utf8" });
    return { file, status: result.status, stdout: result.stdout, stderr: result.stderr };
}
