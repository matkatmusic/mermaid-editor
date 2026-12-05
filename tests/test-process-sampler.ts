// A worker thread: a test that blocks the test thread (spawnSync) does not stop these samples.
import { spawnSync } from "node:child_process";
import { countTestProcesses, type TestProcesses } from "./test-process-count.ts";

function collectTestProcesses(foundProcesses: TestProcesses) {
    const { stdout } = spawnSync("ps", ["-Awwo", "pid,ppid,command"], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
    const sampledProcesses = countTestProcesses(stdout, process.pid);
    for (const [processId, command] of sampledProcesses.servers) {
        foundProcesses.servers.set(processId, command);
    }
    for (const [processId, command] of sampledProcesses.chromes) {
        foundProcesses.chromes.set(processId, command);
    }
}

function reportTestProcesses(workerScope: Worker, sampleTimer: ReturnType<typeof setInterval>, foundProcesses: TestProcesses) {
    clearInterval(sampleTimer);
    collectTestProcesses(foundProcesses);
    workerScope.postMessage(foundProcesses);
}

function main() {
    const workerScope = self as unknown as Worker;
    const foundProcesses: TestProcesses = { servers: new Map(), chromes: new Map() };
    collectTestProcesses(foundProcesses);
    const sampleTimer = setInterval(collectTestProcesses, 100, foundProcesses);
    // Any message ends the samples and asks for the result.
    workerScope.onmessage = reportTestProcesses.bind(undefined, workerScope, sampleTimer, foundProcesses);
    workerScope.postMessage(foundProcesses);
}

// import.meta.main is false inside a worker, so a static block starts the sampler when the worker loads.
class ProcessSamplerWorker {
    static {
        main();
    }
}
