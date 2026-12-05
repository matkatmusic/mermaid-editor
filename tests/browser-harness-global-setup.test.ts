import { test } from "node:test";
import assert from "node:assert/strict";
// import { computeHashPort } from "./browser-harness.ts";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { waitMilliseconds } from "./cdp.ts";
import { countTestProcesses } from "./test-process-count.ts";

interface ChildRun {
    child: ChildProcess;
    output: string;
    closed: boolean;
}

function createEnvironmentWithoutSharedStart(): NodeJS.ProcessEnv {
    const childEnvironment = { ...process.env };
    // delete childEnvironment.NODE_TEST_CONTEXT;
    delete childEnvironment.SHARED_SERVER_PORT;
    delete childEnvironment.SHARED_CDP_PORT;
    delete childEnvironment.SHARED_DIAGRAMS_DIR;
    return childEnvironment;
}

function writeEmptySettingsFile(): string {
    const emptySettingsPath = join(mkdtempSync(join(tmpdir(), "empty-bunfig-")), "bunfig.toml");
    writeFileSync(emptySettingsPath, "");
    return emptySettingsPath;
}

function spawnSmallBrowserTestRun(): ChildRun {
    const emptySettingsPath = writeEmptySettingsFile();
    // const child = spawn("node", ["--test", "tests/multi-line-definition-error.test.ts"], { env: childEnvironment });
    const child = spawn("bun", [`--config=${emptySettingsPath}`, "test", "./tests/model/multi-line-definition-error.test.ts"], { env: createEnvironmentWithoutSharedStart() });
    const run: ChildRun = { child, output: "", closed: false };
    function appendChunkToOutput(chunk: Buffer): void {
        run.output += chunk;
    }
    function markRunClosed(): void {
        run.closed = true;
    }
    child.stdout!.on("data", appendChunkToOutput);
    child.stderr!.on("data", appendChunkToOutput);
    child.once("close", markRunClosed);
    return run;
}

async function collectStartedCommandsUntilRunEnds(run: ChildRun): Promise<string[]> {
    const startedCommands: string[] = [];
    while (!run.closed) {
        const listing = spawnSync("ps", ["-Awwo", "pid,ppid,command"], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
        const found = countTestProcesses(listing.stdout, run.child.pid!);
        startedCommands.push(...found.servers.values(), ...found.chromes.values());
        await waitMilliseconds(100);
    }
    return startedCommands;
}

async function test_registerBrowserHooks_fails_with_the_full_command_without_global_setup(): Promise<void> {
    // Step 1: start a run that has no shared start: no SHARED values and an empty Bun settings file.
    const run = spawnSmallBrowserTestRun();
    const childClose = once(run.child, "close");
    // Step 2: until the run ends, record each server and Chrome that it starts.
    const startedCommands = await collectStartedCommandsUntilRunEnds(run);
    // Step 3: the run fails.
    const [exitCode] = await childClose;
    assert.notEqual(exitCode, 0);
    // Step 4: the output holds the command that works.
    // assert.ok(run.output.includes("--test-global-setup=tests/global-browser-setup.ts"), run.output);
    assert.ok(run.output.includes("bun test <file>"), run.output);
    // Step 5: no server and no Chrome started.
    assert.deepEqual(startedCommands, []);
}

test("test_registerBrowserHooks_fails_with_the_full_command_without_global_setup", { timeout: 60_000 }, test_registerBrowserHooks_fails_with_the_full_command_without_global_setup);

// Disabled for task #128: computeHashPort is unused. Lost: no test shows that it gives a stable port in its range, or different ports for different file names.
// test("test_compute_hash_port_is_stable_and_stays_inside_the_range", () => {
//   const first = computeHashPort("example.test.ts", 20000, 10000);
//   assert.equal(computeHashPort("example.test.ts", 20000, 10000), first);
//   assert.ok(first >= 20000 && first < 30000);
// });
//
// test("test_compute_hash_port_gives_different_files_different_ports", () => {
//   assert.notEqual(computeHashPort("a.test.ts", 20000, 10000), computeHashPort("b.test.ts", 20000, 10000));
// });
