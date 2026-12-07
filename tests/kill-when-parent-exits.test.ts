/* eslint-disable check-file/filename-naming-convention -- the filename matches the kill-when-parent-exits.ts it tests, and a rename would edit files outside this job */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

function isProcessAlive(processId: number): boolean {
    try {
        process.kill(processId, 0);
    }
    catch {
        return false;
    }
    return true;
}

async function waitForProcessToDie(processId: number): Promise<boolean> {
    const deadline = Date.now() + 10000;
    while (Date.now() < deadline) {
        const isAlive = isProcessAlive(processId);
        if (!isAlive)
            return true;
        await Bun.sleep(50);
    }
    return false;
}

function waitForParentReady(parent: ReturnType<typeof spawn>): Promise<void> {
    return new Promise((resolve) => parent.stdout!.once("data", resolve));
}

async function assertTargetDiesWhenParentIsKilled(): Promise<void> {
    // Step 1: start a long sleep as the target process.
    const target = spawn("sleep", ["300"], { stdio: "ignore" });
    // Step 2: start a parent process that watches the target, then waits.
    const moduleFilePath = fileURLToPath(new URL("./kill-when-parent-exits.ts", import.meta.url));
    const parentScript = `import { stopProcessWhenParentExits } from ${JSON.stringify(moduleFilePath)}; stopProcessWhenParentExits(${target.pid}); console.log("ready"); setInterval(() => {}, 1000);`;
    const parent = spawn("bun", ["-e", parentScript], { stdio: ["ignore", "pipe", "inherit"] });
    await waitForParentReady(parent);
    // Step 3: the target is still alive while the parent is alive.
    assert.equal(isProcessAlive(target.pid!), true);
    // Step 4: kill the parent with SIGKILL.
    parent.kill("SIGKILL");
    // Step 5: the target dies.
    const targetDied = await waitForProcessToDie(target.pid!);
    if (!targetDied)
        target.kill("SIGKILL");
    assert.equal(targetDied, true);
}

test("stopProcessWhenParentExits kills the target process after the parent process is killed", assertTargetDiesWhenParentIsKilled);
