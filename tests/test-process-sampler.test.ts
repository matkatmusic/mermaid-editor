import { test } from "node:test";
import assert from "node:assert/strict";
import type { TestProcesses } from "./test-process-count.ts";

function receiveNextReport(sampler: Worker): Promise<TestProcesses> {
    return new Promise((resolve) => {
        sampler.onmessage = (event: MessageEvent<TestProcesses>) => resolve(event.data);
    });
}

async function test_reportTestProcessesAfterAnyMessage(): Promise<void> {
    // Step 1: start the sampler as a worker, the same way global-browser-setup.ts does.
    const sampler = new Worker(new URL("./test-process-sampler.ts", import.meta.url).href);
    // Step 2: the first report says the first sample is done.
    await receiveNextReport(sampler);
    // Step 3: any message makes the sampler send the final report.
    const finalReportPromise = receiveNextReport(sampler);
    sampler.postMessage("stop");
    const finalReport = await finalReportPromise;
    sampler.terminate();
    // Step 4: the report holds a server map and a Chrome map.
    assert.ok(finalReport.servers instanceof Map);
    assert.ok(finalReport.chromes instanceof Map);
}

test("test_reportTestProcessesAfterAnyMessage", test_reportTestProcessesAfterAnyMessage);
