import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { createInterface } from "node:readline";
import { waitMilliseconds } from "./cdp.ts";


// The command text must match too, so a reused process number never counts.
function isRunning(processId: number, commandMarker: string) {
    const listing = spawnSync("ps", ["-p", String(processId), "-o", "command="], { encoding: "utf8" });
    return listing.stdout.includes(commandMarker);
}

async function waitUntilStopped(processId: number, commandMarker: string) {
    const deadline = Date.now() + 5000;
    while (isRunning(processId, commandMarker)) {
        assert.ok(Date.now() < deadline, `process ${processId} still runs: ${commandMarker}`);
        await waitMilliseconds(100);
    }
}

// The child starts a stand-in program, watches it, reports its process number, then stays alive.
function getStarterScript() {
    return `
        import { spawn } from "node:child_process";
        import { stopProcessWhenParentExits } from "./tests/killWhenParentExits.ts";
        const standIn = spawn("sleep", ["60"], { stdio: "ignore" });
        stopProcessWhenParentExits(standIn.pid);
        console.log(standIn.pid);
        setInterval(() => {}, 1000);
    `;
}

async function readStandInId(starter: ChildProcess) {
    let standInId = 0;
    for await (const line of createInterface({ input: starter.stdout! })) {
        standInId = Number(line);
        break;
    }
    return standInId;
}

function stopStarterAndStandIn(starter: ChildProcess, standInId: number) {
    starter.kill("SIGKILL");
    const standInRuns = isRunning(standInId, "sleep 60");
    if (standInRuns)
        process.kill(standInId, "SIGKILL");
}

async function assertStandInStopsWhenStarterIsKilled(t: TestContext) {
    // Setup: a child process starts a stand-in program and reports its process number.
    const starter = spawn("node", ["--input-type=module", "-e", getStarterScript()], { stdio: ["ignore", "pipe", "inherit"] });
    const standInId = await readStandInId(starter);
    // Cleanup: a failed run must not leave the two programs that this test started.
    t.after(stopStarterAndStandIn.bind(null, starter, standInId));
    // Check: the stand-in runs before the starter dies.
    assert.ok(isRunning(standInId, "sleep 60"));
    // Action: kill the starter so that it cannot run any cleanup code.
    starter.kill("SIGKILL");
    // Check: the stand-in stops within a few seconds.
    await waitUntilStopped(standInId, "sleep 60");
}

test("test_stopProcessWhenParentExits_stops_a_stand_in_when_its_starter_is_killed", { timeout: 30_000 }, assertStandInStopsWhenStarterIsKilled);

// Disabled for task #128: it starts a second server and Chrome. Lost: no single test shows that the real server and Chrome stop when their starter is killed.
