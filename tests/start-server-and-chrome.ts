import { spawn, type ChildProcess } from "node:child_process";
import { cpSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { waitForPort } from "./cdp.ts";
import { isPortFree } from "./find-free-port.ts";
import { stopProcessWhenParentExits } from "./kill-when-parent-exits.ts";

export interface BrowserSession {
    serverPort: number;
    cdpPort: number;
    diagramsCopyDir: string;
    serverProc: ChildProcess;
    chromeProc: ChildProcess;
    viewerBundlePath: string;
}

async function assertPortsAreFree(serverPort: number, cdpPort: number): Promise<void> {
    const [serverPortFree, cdpPortFree] = await Promise.all([isPortFree(serverPort), isPortFree(cdpPort)]);
    const bothPortsFree = serverPortFree && cdpPortFree;
    if (bothPortsFree)
        return;
    const problems: string[] = [];
    if (!serverPortFree)
        problems.push(`SERVER_PORT ${serverPort} is busy`);
    if (!cdpPortFree)
        problems.push(`CDP_PORT ${cdpPort} is busy`);
    throw new Error(`pick free ports; ${problems.join(", ")}`);
}

function spawnChrome(cdpPort: number): ChildProcess {
    const chromePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
    const userDataDir = mkdtempSync(join(tmpdir(), "phone-view-test-"));
    const chromeProc = spawn(chromePath, [
        "--headless=new",
        "--disable-gpu",
        `--remote-debugging-port=${cdpPort}`,
        `--user-data-dir=${userDataDir}`,
    ], { stdio: "ignore" });
    stopProcessWhenParentExits(chromeProc.pid!);
    return chromeProc;
}

export async function launchServerAndChrome(serverPort: number, cdpPort: number): Promise<BrowserSession> {
    await assertPortsAreFree(serverPort, cdpPort);
    // No build here: the server builds viewer.js when it starts, so the browser tests prove that build.
    // spawnSync("bun", ["build", "viewer.ts", "--outfile", "viewer.js"], { stdio: "inherit" });
    // The server saves into a temp copy so tests never overwrite the real diagrams.
    const diagramsCopyDir = mkdtempSync(join(tmpdir(), "diagrams-copy-"));
    cpSync(join(process.cwd(), "..", "diagrams"), diagramsCopyDir, { recursive: true });
    // const serverProc = spawn("bun", ["server.js", "--port", String(serverPort)], { stdio: "ignore", env: { ...process.env, DIAGRAMS_DIR: diagramsCopyDir, LAST_OPENED_FILE: join(diagramsCopyDir, ".last-opened.json") } });
    // const serverProc = spawn("bun", ["source/app/server.ts", "--port", String(serverPort)], { stdio: "ignore", env: { ...process.env, DIAGRAMS_DIR: diagramsCopyDir, LAST_OPENED_FILE: join(diagramsCopyDir, ".last-opened.json") } });
    // A new folder for each run: only this server start can create the bundle, and no run shares it.
    const viewerBundlePath = join(mkdtempSync(join(tmpdir(), "viewer-bundle-run-")), "viewer.js");
    const serverProc = spawn("bun", ["source/app/server.ts", "--port", String(serverPort)], { stdio: "ignore", env: { ...process.env, DIAGRAMS_DIR: diagramsCopyDir, LAST_OPENED_FILE: join(diagramsCopyDir, ".last-opened.json"), VIEWER_BUNDLE_PATH: viewerBundlePath } });
    stopProcessWhenParentExits(serverProc.pid!);
    await waitForPort(serverPort);

    const chromeProc = spawnChrome(cdpPort);
    // await waitForPort(cdpPort);
    await waitForPort(cdpPort, 30000);
    // return { serverPort, cdpPort, diagramsCopyDir, serverProc, chromeProc };
    return { serverPort, cdpPort, diagramsCopyDir, serverProc, chromeProc, viewerBundlePath };
}
