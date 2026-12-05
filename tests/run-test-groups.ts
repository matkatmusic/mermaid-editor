// "bun run test" starts here. Each group is its own "bun test" run, with its own server and Chrome.
import { stopProcessWhenParentExits } from "./kill-when-parent-exits.ts";

// ponytail: files go to the groups in turn; balance by recorded times if one group is much slower.
export function splitTestFilesIntoGroups(testFiles: string[], groupCount: number): string[][] {
    const groups: string[][] = [];
    for (let groupIndex = 0; groupIndex < groupCount; groupIndex++) {
        groups.push([]);
    }
    for (const [index, testFile] of testFiles.entries()) {
        groups[index % groupCount].push(testFile);
    }
    return groups;
}

function findTestFiles(): string[] {
    const testFiles: string[] = [];
    for (const path of new Bun.Glob("**/*{.test,.spec}.ts").scanSync(".")) {
        const isInsideNodeModules = path.startsWith("node_modules/");
        if (!isInsideNodeModules)
            // "./" makes bun test read the argument as one file, not as a name filter.
            testFiles.push(`./${path}`);
    }
    return testFiles.sort();
}

// A replaced module or global stays replaced for every later file of one "bun test" run.
export function isIsolatedTestSource(sourceText: string): boolean {
    if (sourceText.includes("registerBrowserHooks"))
        return false;
    return /mock\.module\(|replace-page-elements|globalThis\.\w+ = |globalThis as |process\.env\.\w+ = /.test(sourceText);
}

// A group prints its output in one block when it ends.
// async function executeTestGroup(testFiles: string[], groupNumber: number): Promise<number> {
async function executeTestGroup(bunArguments: string[], groupName: string): Promise<number> {
    // const testRun = Bun.spawn(["bun", "test", "--timeout=120000", ...testFiles], { stdout: "pipe", stderr: "pipe" });
    const testRun = Bun.spawn(["bun", ...bunArguments], { stdout: "pipe", stderr: "pipe" });
    stopProcessWhenParentExits(testRun.pid);
    const [standardOutput, errorOutput, exitCode] = await Promise.all([new Response(testRun.stdout).text(), new Response(testRun.stderr).text(), testRun.exited]);
    console.log(`===== test group ${groupName}: exit code ${exitCode} =====\n${standardOutput}${errorOutput}`);
    return exitCode;
}

async function main(): Promise<void> {
    const testGroupCount = 3;
    const sharedTestFiles: string[] = [];
    const isolatedTestFiles: string[] = [];
    for (const testFile of findTestFiles()) {
        if (isIsolatedTestSource(await Bun.file(testFile).text()))
            isolatedTestFiles.push(testFile);
        else
            sharedTestFiles.push(testFile);
    }
    const groups = splitTestFilesIntoGroups(sharedTestFiles, testGroupCount);
    // The isolated group runs alone first: as a fourth group it loads the computer until a browser gives no reply.  The other config has no preload: with --isolate, a preload starts one server and Chrome for each file.
    const isolatedExitCode = await executeTestGroup(["--config=tests/bunfig.isolated.toml", "test", "--isolate", ...isolatedTestFiles], "isolated");
    const exitCodePromises: Promise<number>[] = [];
    for (const [index, testFiles] of groups.entries()) {
        exitCodePromises.push(executeTestGroup(["test", "--timeout=120000", ...testFiles], String(index + 1)));
    }
    // exitCodePromises.push(executeTestGroup(["--config=tests/bunfig.isolated.toml", "test", "--isolate", ...isolatedTestFiles], "isolated"));
    const exitCodes = [isolatedExitCode, ...await Promise.all(exitCodePromises)];
    for (const exitCode of exitCodes) {
        if (exitCode !== 0)
            process.exitCode = 1;
    }
}

if (import.meta.main) {
    main();
}
