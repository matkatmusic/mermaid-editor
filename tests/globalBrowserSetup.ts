import { afterAll } from "bun:test";
import { findFreePort } from "./findFreePort.ts";
import { launchServerAndChrome, type BrowserSession } from "./startServerAndChrome.ts";
import { type TestProcesses } from "./testProcessCount.ts";

class BrowserTestState {
    private static instance: BrowserTestState | undefined = undefined;
    public session: BrowserSession | undefined = undefined;
    public sampler: Worker | undefined = undefined;

    private constructor() {}

    public static getInstance(): BrowserTestState {
        BrowserTestState.instance ??= new BrowserTestState();
        return BrowserTestState.instance;
    }
}

// The samples run in tests/test-process-sampler.ts now. The old code, from when node ran the tests:

function receiveSamplerMessage(): Promise<TestProcesses> {
    return new Promise<TestProcesses>((resolve) => {
        BrowserTestState.getInstance().sampler!.onmessage = (event: MessageEvent<TestProcesses>) => resolve(event.data);
    });
}

export function formatProcessCountMessage(foundProcesses: TestProcesses): string {
    const lines = ["The test run must start exactly 1 server and 1 Chrome. Found processes:"];
    for (const [processId, command] of foundProcesses.servers) {
        lines.push(`${processId} ${command}`);
    }
    for (const [processId, command] of foundProcesses.chromes) {
        lines.push(`${processId} ${command}`);
    }
    return lines.join("\n");
}

// Runs once before all test files: one server and one Chrome for the whole run.
export async function launchSharedBrowserSession() {
    const serverPort = Number(process.env.SERVER_PORT) || await findFreePort();
    const cdpPort = Number(process.env.CDP_PORT) || await findFreePort();
    // Remove viewer.js so that only the server start can supply it.
    // Disabled: pages of other test runs read this file, and the server start replaces it with a rename.
    const session = await launchServerAndChrome(serverPort, cdpPort);
    BrowserTestState.getInstance().session = session;
    process.env.SHARED_SERVER_PORT = String(session.serverPort);
    process.env.SHARED_CDP_PORT = String(session.cdpPort);
    process.env.SHARED_DIAGRAMS_DIR = session.diagramsCopyDir;
    process.env.SHARED_VIEWER_BUNDLE_PATH = session.viewerBundlePath;
    BrowserTestState.getInstance().sampler = new Worker(new URL("./testProcessSampler.ts", import.meta.url).href);
    // The first message says that the first sample is done.
    await receiveSamplerMessage();
    afterAll(stopSharedBrowserSession, 60_000);
}

export async function stopSharedBrowserSession() {
    const state = BrowserTestState.getInstance();
    const reportReceived = receiveSamplerMessage();
    state.sampler!.postMessage("stop");
    const foundProcesses = await reportReceived;
    state.sampler!.terminate();
    state.session!.chromeProc.kill("SIGKILL");
    state.session!.serverProc.kill();
    reportWrongProcessCounts(foundProcesses);
}

function reportWrongProcessCounts(foundProcesses: TestProcesses): void {
    if (foundProcesses.servers.size !== 1) {
        console.error(formatProcessCountMessage(foundProcesses));
        process.exitCode = 1;
    }
    if (foundProcesses.chromes.size !== 1) {
        console.error(formatProcessCountMessage(foundProcesses));
        process.exitCode = 1;
    }
}

// bunfig.toml preloads this file, so this runs once per test run, before any test file loads.
export default await launchSharedBrowserSession();
