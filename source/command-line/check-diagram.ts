/* eslint-disable check-file/filename-naming-convention -- the command-line name check-diagram.ts is used by the README and the test helpers */
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseEditorGraph } from "../model/editorGraphParse.ts";
import { buildSourceWithEmptyTextsNamed } from "../model/labelCode.ts";
import { closeCdp, closeCdpPage, executeExpression, openCdp, waitForPort } from "../../tests/cdp.ts";
import { stopProcessWhenParentExits } from "../../tests/kill-when-parent-exits.ts";

function getChromePath() {
    return "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
}

function getMermaidPath() {
    return join(import.meta.dirname, "../../node_modules/mermaid/dist/mermaid.min.js");
}

async function getFreePort() {
    const probe = createServer();
    await new Promise<void>((resolve) => probe.listen(0, resolve));
    const port = (probe.address() as { port: number }).port;
    await new Promise<void>((resolve) => probe.close(resolve as () => void));
    return port;
}

async function launchHeadlessChrome() {
    const cdpPort = await getFreePort();
    const userDataDir = mkdtempSync(join(tmpdir(), "check-diagram-chrome-"));
    const chrome: ChildProcess = spawn(getChromePath(), ["--headless=new", "--disable-gpu", `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${userDataDir}`], { stdio: "ignore" });
    stopProcessWhenParentExits(chrome.pid!);
    await waitForPort(cdpPort);
    return { cdpPort, userDataDir, chrome };
}

async function executeMermaidParse(cdpPort: number, source: string) {
    await openCdp(cdpPort);
    await executeExpression(readFileSync(getMermaidPath(), "utf8"));
    // The same limits as getMermaidOptions in render.ts.
    await executeExpression("mermaid.initialize({ startOnLoad: false, maxTextSize: 1000000, maxEdges: 1500 })");
    // const message: string = await executeExpression(`mermaid.parse(${JSON.stringify(source)}).then(() => "", (error) => String(error.message ?? error))`);
    const message: string = await executeExpression(`mermaid.parse(${JSON.stringify(buildSourceWithEmptyTextsNamed(source))}).then(() => "", (error) => String(error.message ?? error))`);
    return message;
}

// mermaid.parse needs a DOM (it fails under bun), so run it in headless Chrome.
async function getMermaidProblem(source: string) {
    // A test run sets SHARED_CDP_PORT: use the Chrome of the run and start none.
    const sharedCdpPort = process.env.SHARED_CDP_PORT;
    const launched = sharedCdpPort ? undefined : await launchHeadlessChrome();
    const cdpPort = launched ? launched.cdpPort : Number(sharedCdpPort);
    const message = await executeMermaidParse(cdpPort, source);
    if (sharedCdpPort) {
        await closeCdpPage(cdpPort);
    }
    closeCdp();
    if (launched) {
        launched.chrome.kill();
        rmSync(launched.userDataDir, { recursive: true, force: true });
    }
    return message.replace(/\s*\n\s*/g, " ");
}

async function main() {
    const file = process.argv[2];
    const source = readFileSync(file, "utf8");
    const { problems } = parseEditorGraph(source);
    const mermaidProblem = await getMermaidProblem(source);
    if (mermaidProblem)
        problems.push(`Mermaid: ${mermaidProblem}`);
    if (problems.length) {
        console.log(problems.join("\n"));
        process.exit(1);
    }
    console.log(`OK ${file}`);
    process.exit(0);
}

if (import.meta.main) {
    main();
}
