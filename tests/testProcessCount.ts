export interface TestProcesses {
    servers: Map<number, string>;
    chromes: Map<number, string>;
}

interface ProcessLine {
    processId: number;
    parentProcessId: number;
    command: string;
}

function parseProcessLines(psOutput: string): ProcessLine[] {
    const processLines: ProcessLine[] = [];
    const psLines = psOutput.split("\n");
    for (const line of psLines) {
        const match = line.match(/^\s*(\d+)\s+(\d+)\s+(.*)$/);
        if (match) {
            processLines.push({ processId: Number(match[1]), parentProcessId: Number(match[2]), command: match[3] });
        }
    }
    return processLines;
}

function addTestProcess(testProcesses: TestProcesses, processId: number, command: string): void {
    const serverCommandPattern = /server\.(js|ts) --port/;
    const isServer = serverCommandPattern.test(command);
    if (isServer) {
        testProcesses.servers.set(processId, command);
    }
    const hasDebuggingPort = command.includes("--remote-debugging-port");
    if (hasDebuggingPort) {
        const isChromeHelper = command.includes("--type=");
        if (!isChromeHelper) {
            testProcesses.chromes.set(processId, command);
        }
    }
}

function isNewRunChild(runProcessIds: Set<number>, processId: number, parentProcessId: number): boolean {
    const isRunChild = runProcessIds.has(parentProcessId);
    if (!isRunChild) {
        return false;
    }
    const isAlreadyCounted = runProcessIds.has(processId);
    return !isAlreadyCounted;
}

function collectNewChildProcesses(processLines: ProcessLine[], runProcessIds: Set<number>, testProcesses: TestProcesses): boolean {
    let foundNewChild = false;
    for (const { processId, parentProcessId, command } of processLines) {
        const isNewChild = isNewRunChild(runProcessIds, processId, parentProcessId);
        if (!isNewChild) {
            continue;
        }
        runProcessIds.add(processId);
        foundNewChild = true;
        addTestProcess(testProcesses, processId, command);
    }
    return foundNewChild;
}

export function countTestProcesses(psOutput: string, runnerProcessId: number): TestProcesses {
    const processLines = parseProcessLines(psOutput);
    const testProcesses: TestProcesses = { servers: new Map(), chromes: new Map() };
    const runProcessIds = new Set<number>([runnerProcessId]);
    let foundNewChild = true;
    while (foundNewChild) {
        foundNewChild = collectNewChildProcesses(processLines, runProcessIds, testProcesses);
    }
    return testProcesses;
}
