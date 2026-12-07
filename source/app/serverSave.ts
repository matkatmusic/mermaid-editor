// import { accessSync, chmodSync, constants, lstatSync, readlinkSync, realpathSync, renameSync, statSync } from "node:fs";
import { accessSync, chmodSync, constants, lstatSync, readlinkSync, realpathSync, renameSync, statSync } from "node:fs";
// import { resolve } from "node:path";
import { dirname, resolve } from "node:path";

// A save through a link writes the target, also when the target is missing.
function findLinkTarget(path: string): string {
    const facts = lstatSync(path, { throwIfNoEntry: false });
    if (!facts)
        return path;
    const isLink = facts.isSymbolicLink();
    if (!isLink)
        return path;
    return findLinkTarget(resolve(realpathSync(dirname(path)), readlinkSync(path)));
}

// This copy keeps Finder tags and the creation date. Bun and node cannot do that.
async function copyFileWithItsExtraData(fromPath: string, toPath: string) {
    const copy = Bun.spawn(["/bin/cp", "-cp", fromPath, toPath], { stdout: "ignore", stderr: "pipe" });
    const [errorText, exitCode] = await Promise.all([new Response(copy.stderr).text(), copy.exited]);
    if (exitCode !== 0)
        throw new Error(errorText);
}

class SaveQueue {
    private static instance: SaveQueue | undefined;
    public readonly latestSaveByPath = new Map<string, Promise<void>>();

    private constructor() {}

    public static getInstance(): SaveQueue {
        if (!SaveQueue.instance)
            SaveQueue.instance = new SaveQueue();
        return SaveQueue.instance;
    }
}

// A rename during a copy makes cp fail, so saves of one file run one after the other.
// ponytail: this orders one server process only; another program can still make cp fail.
export async function writeFileByRename(path: string, text: string) {
    const targetPath = findLinkTarget(path);
    const latestSaveByPath = SaveQueue.getInstance().latestSaveByPath;
    const earlierSave = latestSaveByPath.get(targetPath);
    function replaceTargetFile() {
        return replaceFileByRename(targetPath, text);
    }
    const save = Promise.allSettled([earlierSave]).then(replaceTargetFile);
    latestSaveByPath.set(targetPath, save);
    await save;
}

// A reader must never get a half file: write a new file next to the target, then rename it into place.
// async function writeFileByRename(path: string, text: string) {
async function replaceFileByRename(targetPath: string, text: string) {
    // const targetPath = findLinkTarget(path);
    const targetFacts = statSync(targetPath, { throwIfNoEntry: false });
    // A rename also replaces a read-only file, so refuse that here.
    if (targetFacts)
        accessSync(targetPath, constants.W_OK);
    const temporaryPath = `${targetPath}.${crypto.randomUUID()}.tmp`;
    if (targetFacts) {
        if (process.platform === "darwin")
            await copyFileWithItsExtraData(targetPath, temporaryPath);
    }
    await Bun.write(temporaryPath, text);
    if (targetFacts)
        chmodSync(temporaryPath, targetFacts.mode & 0o7777);
    renameSync(temporaryPath, targetPath);
}
