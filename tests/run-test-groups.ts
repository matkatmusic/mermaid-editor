// "bun run test" starts here. Each group is its own "bun test" run, with its own server and Chrome.
import { killWhenParentExits } from "./kill-when-parent-exits.ts";

const TEST_GROUP_COUNT = 3;

// ponytail: files go to the groups in turn; balance by recorded times if one group is much slower.
export function splitTestFilesIntoGroups(testFiles: string[], groupCount: number): string[][] {
    const groups: string[][] = Array.from({ length: groupCount }, () => []);
    for (const [index, testFile] of testFiles.entries()) {
        groups[index % groupCount].push(testFile);
    }
    return groups;
}

function findTestFiles(): string[] {
    const testFiles: string[] = [];
    for (const path of new Bun.Glob("**/*{.test,.spec}.ts").scanSync(".")) {
        if (!path.startsWith("node_modules/"))
            // "./" makes bun test read the argument as one file, not as a name filter.
            testFiles.push(`./${path}`);
    }
    return testFiles.sort();
}

// The output of a group prints in one block when the group ends, so the groups do not mix their lines.
async function runTestGroup(testFiles: string[], groupNumber: number): Promise<number> {
    const testRun = Bun.spawn(["bun", "test", "--timeout=120000", ...testFiles], { stdout: "pipe", stderr: "pipe" });
    killWhenParentExits(testRun.pid);
    const [standardOutput, errorOutput, exitCode] = await Promise.all([new Response(testRun.stdout).text(), new Response(testRun.stderr).text(), testRun.exited]);
    console.log(`===== test group ${groupNumber}: exit code ${exitCode} =====\n${standardOutput}${errorOutput}`);
    return exitCode;
}

if (import.meta.main) {
    const groups = splitTestFilesIntoGroups(findTestFiles(), TEST_GROUP_COUNT);
    const exitCodes = await Promise.all(groups.map((testFiles, index) => runTestGroup(testFiles, index + 1)));
    for (const exitCode of exitCodes) {
        if (exitCode !== 0)
            process.exitCode = 1;
    }
}
