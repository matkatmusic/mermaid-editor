import { before, after } from "node:test";
import { setDefaultTimeout } from "bun:test";
import assert from "node:assert/strict";
import { cpSync, readdirSync, rmSync } from "node:fs";
import { basename, join } from "node:path";
import { closeCdp, closeCdpPage, openCdp, executeExpression, send, waitMilliseconds, waitForFunction, waitForExpression } from "./cdp.ts";
// import { EDITOR_FIXTURE_NAME, editorFixtureSource } from "./fixtures.ts";

// eslint-disable-next-line no-restricted-syntax -- 61 files import SERVER_PORT by name and are outside this job
export let SERVER_PORT: number = Number(process.env.SHARED_SERVER_PORT);
// let CDP_PORT: number;

// let serverProc: ChildProcess;
// let chromeProc: ChildProcess;

// // ponytail: hash-derived port per test file name, so test files never share ports.
// export function computeHashPort(fileName: string, base: number, range: number): number {
//   let hash = 0;
//   for (let i = 0; i < fileName.length; i++)
//     hash = (hash * 31 + fileName.charCodeAt(i)) >>> 0;
//   return base + (hash % range);
// }

// Gives every test file the same diagrams the first file saw: removes files tests created, restores files tests changed.
function resetSharedDiagramsDir(diagramsCopyDir: string) {
    for (const entryName of readdirSync(diagramsCopyDir))
        rmSync(join(diagramsCopyDir, entryName), { recursive: true, force: true });
    cpSync(join(process.cwd(), "..", "diagrams"), diagramsCopyDir, { recursive: true });
}

function readSharedDiagramsDirOrThrow(fileName: string): string {
    const sharedDiagramsDir = process.env.SHARED_DIAGRAMS_DIR;
    if (!sharedDiagramsDir) {
        throw new Error(`${fileName} needs the shared server and Chrome. Run it with: bun test <file>, from the mermaid-editor folder (bunfig.toml starts them).`);
    }
    return sharedDiagramsDir;
}

// A closed page does not stop a server handler.  A late diagram read then writes the last-opened file of the next test.
function getCountPageRequestsScript(): string {
    return `
    const pageFetch = window.fetch.bind(window);
    window.openRequestCount = 0;
    window.fetch = (...fetchArguments) => {
        window.openRequestCount++;
        return pageFetch(...fetchArguments).finally(() => window.openRequestCount--);
    };
`;
}

export async function stopPageRequests() {
    await executeExpression("window.fetch = () => new Promise(() => {}); true");
    await waitForExpression("window.openRequestCount === 0");
}

async function openCdpPageAtServer(serverPort: number, cdpPort: number) {
    await openCdp(cdpPort);
    await send("Page.enable");
    await send("Runtime.enable");
    await send("Page.addScriptToEvaluateOnNewDocument", { source: getCountPageRequestsScript() });
    // Tall viewport so the phone frame's bottom buttons aren't below the fold for elementFromPoint checks.
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: `http://localhost:${serverPort}` });
    await waitForFunction("loadDiagram");
}

async function waitForRaiseIssueInCodeBox(): Promise<string> {
    const start = Date.now();
    // let codeValue = await executeExpression("codeBox.value");
    let codeValue = await executeExpression<string>("codeBox.value");
    while (true) {
        const isWithinWait = Date.now() - start < 5000;
        const hasRaiseIssue = codeValue.includes("RAISE_ISSUE");
        const keepWaiting = isWithinWait && !hasRaiseIssue;
        if (!keepWaiting)
            break;
        await waitMilliseconds(100);
        // codeValue = await executeExpression("codeBox.value");
        codeValue = await executeExpression<string>("codeBox.value");
    }
    return codeValue;
}

async function initSetup(fileName: string) {
    // Scenario: connect to the shared server and Chrome, reset the diagrams, and open a page.
    const sharedDiagramsDir = readSharedDiagramsDirOrThrow(fileName);
    SERVER_PORT = Number(process.env.SHARED_SERVER_PORT);
    const cdpPort = Number(process.env.SHARED_CDP_PORT);
    resetSharedDiagramsDir(sharedDiagramsDir);
    // if (sharedDiagramsDir) {
    //   SERVER_PORT = Number(process.env.SHARED_SERVER_PORT);
    //   CDP_PORT = Number(process.env.SHARED_CDP_PORT);
    //   resetSharedDiagramsDir(sharedDiagramsDir);
    // } else {
    //   SERVER_PORT = Number(process.env.SERVER_PORT) || computeHashPort(fileName, 20000, 10000);
    //   CDP_PORT = Number(process.env.CDP_PORT) || computeHashPort(fileName, 30000, 10000);
    //   const session = await startServerAndChrome(SERVER_PORT, CDP_PORT);
    //   serverProc = session.serverProc;
    //   chromeProc = session.chromeProc;
    // }

    await openCdpPageAtServer(SERVER_PORT, cdpPort);
    // Step: on a fresh page load, the default diagram is already showing.
    const codeValue = await waitForRaiseIssueInCodeBox();
    // assert.ok(codeValue.includes("RAISE_ISSUE"));
    const lastOpenedReply = await (await fetch(`http://localhost:${SERVER_PORT}/api/last-opened`)).text();
    assert.ok(codeValue.includes("RAISE_ISSUE"), `last opened: ${lastOpenedReply.slice(0, 200)}\ncode box: ${codeValue.slice(0, 200)}`);
    await executeExpression("loadDiagram('accountability.mmd')");
    // await waitMilliseconds(300);
}

function clearSetupFailure() {}

async function closeBrowserSession(setupDone: Promise<void>) {
    await setupDone.catch(clearSetupFailure); // after() can run before before() finishes when no test matches
    // if (serverProc) {
    //   const restoreFixture = fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: "PUT", body: editorFixtureSource, signal: AbortSignal.timeout(2000) });
    //   await restoreFixture.catch(clearSetupFailure);
    // }
    await stopPageRequests();
    closeCdp();
    if (process.env.SHARED_DIAGRAMS_DIR)
        await closeCdpPage(Number(process.env.SHARED_CDP_PORT));
    // chromeProc?.kill("SIGKILL"); serverProc?.kill();
}

// Each test file calls this once to open its own page in the server and Chrome of the run.
export function registerBrowserHooks(testFileUrl: string, afterSetup?: () => Promise<void>) {
    const fileName = basename(testFileUrl);
    // Bun stops a test after 5 seconds, so each browser test file must raise the limit.
    setDefaultTimeout(120_000);
    let setupDone: Promise<void> = Promise.resolve();
    const executeSetupAndExtra = async () => {
        await initSetup(fileName);
        if (afterSetup)
            await afterSetup();
    };
    const launchSetup = () => (setupDone = executeSetupAndExtra());
    before(launchSetup, { timeout: 60_000 });

    const closeSession = () => closeBrowserSession(setupDone);
    after(closeSession);
}
