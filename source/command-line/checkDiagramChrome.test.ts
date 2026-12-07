import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import type { Readable } from "node:stream";
import { once } from "node:events";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { waitMilliseconds } from "../../tests/cdp.ts";
// import { cli } from "./checkDiagramTestHelpers.ts";
import { getCheckDiagramScriptPath } from "./checkDiagramTestHelpers.ts";

function findChromeStartedBy(starterId: number) {
    const listing = spawnSync("ps", ["-axo", "pid=,ppid=,command="], { encoding: "utf8" });
    for (const line of listing.stdout.split("\n")) {
        const trimmedLine = line.trim();
        const words = trimmedLine.split(/\s+/);
        const processId = Number(words[0]);
        const parentId = Number(words[1]);
        if (parentId === starterId) {
            const isChromeLine = line.includes("check-diagram-chrome-");
            if (isChromeLine)
                return processId;
        }
    }
    return 0;
}

async function listPageIds(port: string): Promise<string[]> {
    const response = await fetch(`http://localhost:${port}/json/list`);
    const targets = (await response.json()) as { id: string; type: string }[];
    const pageIds: string[] = [];
    for (const target of targets) {
        const isPage = target.type === "page";
        if (isPage)
            pageIds.push(target.id);
    }
    return pageIds;
}

async function readAllText(stream: Readable): Promise<string> {
    stream.setEncoding("utf8");
    let text = "";
    for await (const chunk of stream)
        text += chunk;
    return text;
}

function isStillRunning(checker: ChildProcess): boolean {
    const hasNoExitCode = checker.exitCode === null;
    const hasNoSignal = checker.signalCode === null;
    return hasNoExitCode && hasNoSignal;
}

async function waitForExitWhileWatchingForChrome(checker: ChildProcess): Promise<boolean> {
    let startedChrome = false;
    while (isStillRunning(checker)) {
        const chromeId = findChromeStartedBy(checker.pid!);
        const hasStartedChrome = chromeId !== 0;
        if (hasStartedChrome)
            startedChrome = true;
        await waitMilliseconds(20);
    }
    return startedChrome;
}

async function assertCheckerReportedOk(checkerClose: Promise<unknown[]>, stdoutText: Promise<string>, file: string) {
    const [exitCode] = await checkerClose;
    assert.equal(exitCode, 0);
    const stdout = await stdoutText;
    assert.equal(stdout.trim(), `OK ${file}`);
}

async function assertNoNewPages(port: string, pageIdsBefore: string[]) {
    const pageIdsAfter = await listPageIds(port);
    const newPageIds: string[] = [];
    for (const pageId of pageIdsAfter) {
        const isNew = !pageIdsBefore.includes(pageId);
        if (isNew)
            newPageIds.push(pageId);
    }
    assert.deepEqual(newPageIds, []);
}

async function assertCheckDiagramUsesTheGivenChromeAndStartsNone(t: TestContext) {
    // Step 1: the global setup of the test run gives the shared Chrome.
    const sharedPort = process.env.SHARED_CDP_PORT;
    assert.ok(sharedPort, "SHARED_CDP_PORT is not set");
    // Step 2: record the ids of the pages that are open before the command runs.
    const pageIdsBefore = await listPageIds(sharedPort);
    // Step 3: start the command on a small valid diagram and collect its output.
    const file = join(mkdtempSync(join(tmpdir(), "check-diagram-")), "test.mmd");
    writeFileSync(file, 'flowchart TD\n  B_A["A"]\n');
    const cli = getCheckDiagramScriptPath();
    const checker = spawn("bun", [cli, file]);
    t.after(checker.kill.bind(checker, "SIGKILL"));
    const checkerClose = once(checker, "close");
    const stdoutText = readAllText(checker.stdout);
    // Step 4: until the command exits, watch for a Chrome that the command starts.
    const startedChrome = await waitForExitWhileWatchingForChrome(checker);
    // Step 5: the command reports that the diagram is correct.
    await assertCheckerReportedOk(checkerClose, stdoutText, file);
    // Step 6: the command never started a Chrome of its own.
    assert.equal(startedChrome, false, "the command started its own Chrome");
    // Step 7: the command closed its tab, so no new page is open.
    await assertNoNewPages(sharedPort, pageIdsBefore);
}

test("test_check_diagram_uses_the_given_chrome_and_starts_none", { timeout: 30_000 }, assertCheckDiagramUsesTheGivenChromeAndStartsNone);

// Disabled for task #128: it starts a second Chrome. Lost: no test shows that the Chrome of check-diagram stops when check-diagram is killed.
// // The command text must match too, so a reused process number never counts.
// function isRunning(processId: number, commandMarker: string) {
//     const listing = spawnSync("ps", ["-p", String(processId), "-o", "command="], { encoding: "utf8" });
//     return listing.stdout.includes(commandMarker);
// }
//
// test("test_check_diagram_chrome_exits_when_the_checker_is_killed", { timeout: 30_000 }, async (t) => {
//     // Setup: start the checker and wait until its Chrome runs.
//     const file = join(mkdtempSync(join(tmpdir(), "check-diagram-")), "test.mmd");
//     writeFileSync(file, 'flowchart TD\n  B_A["A"]\n');
//     const checker = spawn("bun", [cli, file], { stdio: "ignore" });
//     t.after(() => checker.kill("SIGKILL"));
//     let chromeId = 0;
//     const startDeadline = Date.now() + 5000;
//     while (chromeId === 0) {
//         assert.ok(Date.now() < startDeadline, "the checker did not start Chrome");
//         await waitMilliseconds(50);
//         chromeId = findChromeStartedBy(checker.pid!);
//     }
//     // Cleanup: a failed run must not leave the Chrome that this test started.
//     t.after(() => {
//         if (isRunning(chromeId, "check-diagram-chrome-"))
//             process.kill(chromeId, "SIGKILL");
//     });
//     // Action: kill the checker so that it cannot run any cleanup code.
//     checker.kill("SIGKILL");
//     // Check: Chrome stops within a few seconds.
//     const stopDeadline = Date.now() + 5000;
//     while (isRunning(chromeId, "check-diagram-chrome-")) {
//         assert.ok(Date.now() < stopDeadline, `Chrome ${chromeId} still runs`);
//         await waitMilliseconds(100);
//     }
// });
