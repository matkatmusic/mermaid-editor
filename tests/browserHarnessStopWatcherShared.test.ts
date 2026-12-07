import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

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
