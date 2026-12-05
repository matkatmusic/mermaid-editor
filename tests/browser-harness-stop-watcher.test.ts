import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
// import { createServer, type AddressInfo } from "node:net";
import { createInterface } from "node:readline";
import { waitMilliseconds } from "./cdp.ts";

// function getFreePort() {
//     return new Promise<number>((resolve) => {
//         const probe = createServer();
//         probe.listen(0, () => {
//             const { port } = probe.address() as AddressInfo;
//             probe.close(() => resolve(port));
//         });
//     });
// }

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
        import { stopProcessWhenParentExits } from "./tests/kill-when-parent-exits.ts";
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

function listProcessLines() {
    return spawnSync("ps", ["-Awwo", "pid=,command="], { encoding: "utf8" }).stdout.split("\n");
}

function findServerLine(lines: string[], serverPort: string) {
    const serverPattern = new RegExp(`server\\.(js|ts) --port ${serverPort}\\b`);
    for (const line of lines) {
        const isServerLine = serverPattern.test(line);
        if (isServerLine)
            return line;
    }
    return undefined;
}

function findMainChromeLine(lines: string[], cdpPort: string) {
    for (const line of lines) {
        const hasDebuggingPort = line.includes(`--remote-debugging-port=${cdpPort}`);
        if (hasDebuggingPort) {
            const isHelperProcess = line.includes("--type=");
            if (!isHelperProcess)
                return line;
        }
    }
    return undefined;
}

function containsStopWatcher(lines: string[], processId: number) {
    for (const line of lines) {
        const isWatcherLine = line.includes("target_start=");
        if (isWatcherLine) {
            const namesProcess = line.trimEnd().endsWith(` ${processId}`);
            if (namesProcess)
                return true;
        }
    }
    return false;
}

function assertStopWatcherNamesEachProgram(lines: string[], programLines: string[]) {
    for (const programLine of programLines) {
        const processId = Number.parseInt(programLine, 10);
        const hasWatcher = containsStopWatcher(lines, processId);
        assert.ok(hasWatcher, `no stop watcher for process ${processId}`);
    }
}

function assertSharedServerAndChromeEachHaveAStopWatcher() {
    // Setup: the shared server port and the shared Chrome port are known.
    const serverPort = process.env.SHARED_SERVER_PORT;
    const cdpPort = process.env.SHARED_CDP_PORT;
    assert.ok(serverPort, "SHARED_SERVER_PORT is not set");
    assert.ok(cdpPort, "SHARED_CDP_PORT is not set");
    // Action: list every process with its full command.
    const lines = listProcessLines();
    // Check: the shared server and the main Chrome process run.
    const serverLine = findServerLine(lines, serverPort);
    assert.ok(serverLine, `no server on port ${serverPort}`);
    const chromeLine = findMainChromeLine(lines, cdpPort);
    assert.ok(chromeLine, `no Chrome on port ${cdpPort}`);
    // Check: a stop watcher names each of the two process numbers.
    assertStopWatcherNamesEachProgram(lines, [serverLine, chromeLine]);
}

test("test_the_shared_server_and_Chrome_each_have_a_stop_watcher", assertSharedServerAndChromeEachHaveAStopWatcher);

// Disabled for task #128: it starts a second server and Chrome. Lost: no single test shows that the real server and Chrome stop when their starter is killed.
// test("test_server_and_chrome_exit_when_the_process_that_started_them_is_killed", { timeout: 60_000 }, async (t) => {
//     // Setup: a child process starts the harness, reports the two process numbers, then stays alive.
//     const serverPort = await getFreePort();
//     const cdpPort = await getFreePort();
//     const starterScript = `
//         import { startServerAndChrome } from "./tests/browser-harness.ts";
//         const session = await startServerAndChrome(${serverPort}, ${cdpPort});
//         console.log(JSON.stringify({ serverId: session.serverProc.pid, chromeId: session.chromeProc.pid }));
//         setInterval(() => {}, 1000);
//     `;
//     const starter = spawn("node", ["--input-type=module", "-e", starterScript], { stdio: ["ignore", "pipe", "inherit"] });
//     t.after(() => starter.kill("SIGKILL"));
//     // The harness also prints build output, so take the first line that holds the report.
//     let report = "";
//     for await (const line of createInterface({ input: starter.stdout! })) {
//         if (line.startsWith("{")) {
//             report = line;
//             break;
//         }
//     }
//     const { serverId, chromeId } = JSON.parse(report);
//     const serverMarker = `server.js --port ${serverPort}`;
//     const chromeMarker = `--remote-debugging-port=${cdpPort}`;
//     // Cleanup: a failed run must not leave the two programs that this test started.
//     t.after(() => {
//         if (isRunning(serverId, serverMarker))
//             process.kill(serverId, "SIGKILL");
//         if (isRunning(chromeId, chromeMarker))
//             process.kill(chromeId, "SIGKILL");
//     });
//     // Check: both run before the starter dies.
//     assert.ok(isRunning(serverId, serverMarker));
//     assert.ok(isRunning(chromeId, chromeMarker));
//     // Action: kill the starter so that it cannot run any cleanup code.
//     starter.kill("SIGKILL");
//     // Check: both stop within a few seconds.
//     await waitUntilStopped(serverId, serverMarker);
//     await waitUntilStopped(chromeId, chromeMarker);
// });
