import { before, after } from "node:test";
import { setDefaultTimeout } from "bun:test";
import assert from "node:assert/strict";
import { cpSync, readdirSync, rmSync } from "node:fs";
import { basename, join } from "node:path";
import { closeCdp, closeCdpPage, openCdp, executeExpression, send, waitMilliseconds, waitForFunction, waitForExpression } from "./cdp.ts";

// eslint-disable-next-line no-restricted-syntax -- 61 files import SERVER_PORT by name and are outside this job
export let SERVER_PORT: number = Number(process.env.SHARED_SERVER_PORT);


// // ponytail: hash-derived port per test file name, so test files never share ports.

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

// A closed page keeps its server handler running. A late diagram read then writes the next test's last-opened file.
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

// An open dialog blocks the page: answer No, unless a test sets the flag to false.
function getAnswerMissingClassDefsDialogScript(): string {
    return `
    window.isMissingClassDefsDialogAnsweredNo = true;
    new MutationObserver(() => {
        const dialog = document.getElementById('missingClassDefsDialog');
        if (dialog?.open && window.isMissingClassDefsDialogAnsweredNo)
            dialog.querySelector('#missingClassDefsNoBtn').click();
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
`;
}

async function openCdpPageAtServer(serverPort: number, cdpPort: number) {
    await openCdp(cdpPort);
    await send("Page.enable");
    await send("Runtime.enable");
    await send("Page.addScriptToEvaluateOnNewDocument", { source: getCountPageRequestsScript() + getAnswerMissingClassDefsDialogScript() });
    // Tall viewport so the phone frame's bottom buttons aren't below the fold for elementFromPoint checks.
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: `http://localhost:${serverPort}` });
    await waitForFunction("loadDiagram");
}

async function waitForRaiseIssueInCodeBox(): Promise<string> {
    const start = Date.now();
    let codeValue = await executeExpression<string>("codeBox.value");
    while (true) {
        const isWithinWait = Date.now() - start < 5000;
        const hasRaiseIssue = codeValue.includes("RAISE_ISSUE");
        const keepWaiting = isWithinWait && !hasRaiseIssue;
        if (!keepWaiting)
            break;
        await waitMilliseconds(100);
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

    await openCdpPageAtServer(SERVER_PORT, cdpPort);
    // Step: on a fresh page load, the default diagram is already showing.
    const codeValue = await waitForRaiseIssueInCodeBox();
    const lastOpenedReply = await (await fetch(`http://localhost:${SERVER_PORT}/api/last-opened`)).text();
    assert.ok(codeValue.includes("RAISE_ISSUE"), `last opened: ${lastOpenedReply.slice(0, 200)}\ncode box: ${codeValue.slice(0, 200)}`);
    await executeExpression("loadDiagram('accountability.mmd')");
}

function clearSetupFailure() {}

async function closeBrowserSession(setupDone: Promise<void>) {
    await setupDone.catch(clearSetupFailure); // after() can run before before() finishes when no test matches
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
