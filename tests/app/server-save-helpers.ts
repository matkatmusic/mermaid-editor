import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface ReplyLog {
    replyCount: number;
    wrongReplies: string[];
}

function getSaveMilliseconds() {
    // return 10_000;
    return 2_000;
}

// The first lines differ, so a cut long text is not the short text.
function getSavedTexts() {
    return ["flowchart TD\n", `flowchart LR\n${"  B_A --> B_B\n".repeat(20_000)}`];
}

export function getBaseUrl() {
    return `http://localhost:${process.env.SHARED_SERVER_PORT}`;
}

// The server accepts a save to an opened file only after the last-opened file named its path.
export async function registerLastOpenedPath(path: string) {
    const lastOpenedFile = join(process.env.SHARED_DIAGRAMS_DIR!, ".last-opened.json");
    writeFileSync(lastOpenedFile, JSON.stringify({ path }));
    await (await fetch(`${getBaseUrl()}/api/last-opened`)).text();
    rmSync(lastOpenedFile);
}

export function saveOpenedFile(path: string, text: string) {
    return fetch(`${getBaseUrl()}/api/open-file?path=${encodeURIComponent(path)}`, { method: "PUT", body: text, signal: AbortSignal.timeout(5000) });
}

function getResponseText(response: Response) {
    return response.text();
}

function getErrorName(error: Error) {
    return error.name;
}

async function getResponseSummary(response: Response) {
    return { status: response.status, body: await response.text() };
}

function getErrorSummary(error: Error) {
    return { status: 0, body: error.name };
}

async function saveTextUntilEndTime(saveUrl: string, text: string, endTime: number, log: ReplyLog) {
    while (Date.now() < endTime) {
        const responsePromise = fetch(saveUrl, { method: "PUT", body: text, signal: AbortSignal.timeout(5000) });
        const reply = await responsePromise.then(getResponseText, getErrorName);
        if (reply !== "OK")
            log.wrongReplies.push(`save: ${reply.slice(0, 100)}`);
    }
}

async function readTextUntilEndTime(readUrl: string, savedTexts: string[], endTime: number, log: ReplyLog) {
    while (Date.now() < endTime) {
        const responsePromise = fetch(readUrl, { signal: AbortSignal.timeout(5000) });
        const reply = await responsePromise.then(getResponseSummary, getErrorSummary);
        log.replyCount++;
        const isFullText = savedTexts.includes(reply.body);
        if (!isFullText)
            log.wrongReplies.push(`read: ${reply.status} length ${reply.body.length} ${reply.body.slice(0, 20)}`);
    }
}

// Two loops save the two texts and four loops read; returns each reply that is not one of the full texts.
export async function findPartialReplies(saveUrl: string, readUrl: string) {
    const savedTexts = getSavedTexts();
    await (await fetch(saveUrl, { method: "PUT", body: savedTexts[0] })).text();
    const endTime = Date.now() + getSaveMilliseconds();
    const log: ReplyLog = { replyCount: 0, wrongReplies: [] };
    const loops: Promise<void>[] = [saveTextUntilEndTime(saveUrl, savedTexts[0], endTime, log), saveTextUntilEndTime(saveUrl, savedTexts[1], endTime, log)];
    for (let readLoopNumber = 0; readLoopNumber < 4; readLoopNumber++)
        loops.push(readTextUntilEndTime(readUrl, savedTexts, endTime, log));
    await Promise.all(loops);
    console.log("replies", log.replyCount, "not full", log.wrongReplies.length, log.wrongReplies.slice(0, 5));
    return log.wrongReplies;
}
