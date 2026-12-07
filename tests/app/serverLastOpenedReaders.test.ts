import { test } from "node:test";
import assert from "node:assert/strict";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface LastOpenedReadState {
    endTime: number;
    replyCount: number;
    wrongReplies: string[];
}

function getReadMilliseconds(): number {
    // return 10_000;
    return 2_000;
}

function writeNamedDiagrams(names: string[]): void {
    for (const name of names)
        writeFileSync(join(process.env.SHARED_DIAGRAMS_DIR!, name), "flowchart TD\n");
}

function removeNamedDiagrams(names: string[]): void {
    for (const name of names)
        rmSync(join(process.env.SHARED_DIAGRAMS_DIR!, name));
    rmSync(join(process.env.SHARED_DIAGRAMS_DIR!, ".last-opened.json"));
}

function buildDiagramUrls(baseUrl: string, names: string[]): string[] {
    const diagramUrls: string[] = [];
    for (const name of names)
        diagramUrls.push(`${baseUrl}/api/diagrams/${name}`);
    return diagramUrls;
}

function buildFullReplies(names: string[]): string[] {
    const fullReplies: string[] = [];
    for (const name of names)
        fullReplies.push(JSON.stringify({ name }));
    return fullReplies;
}

async function readNamedDiagram(diagramUrl: string, state: LastOpenedReadState): Promise<void> {
    while (Date.now() < state.endTime)
        await (await fetch(diagramUrl, { signal: AbortSignal.timeout(5000) })).text();
}

async function readLastOpened(baseUrl: string, fullReplies: string[], state: LastOpenedReadState): Promise<void> {
    while (Date.now() < state.endTime) {
        const response = await fetch(`${baseUrl}/api/last-opened`, { signal: AbortSignal.timeout(5000) });
        const body = await response.text();
        state.replyCount++;
        const isFullReply = fullReplies.includes(body);
        if (!isFullReply)
            state.wrongReplies.push(`${response.status} ${body}`);
    }
}

async function readAllAtSameTime(baseUrl: string, diagramUrls: string[], fullReplies: string[], state: LastOpenedReadState): Promise<void> {
    await Promise.all([
        readNamedDiagram(diagramUrls[0], state),
        readNamedDiagram(diagramUrls[1], state),
        readNamedDiagram(diagramUrls[0], state),
        readNamedDiagram(diagramUrls[1], state),
        readLastOpened(baseUrl, fullReplies, state),
        readLastOpened(baseUrl, fullReplies, state),
        readLastOpened(baseUrl, fullReplies, state),
        readLastOpened(baseUrl, fullReplies, state),
    ]);
}

async function executeLastOpenedReadersTest(): Promise<void> {
    // Step: two named diagrams with names of different lengths; one read, so that the last-opened file holds a name.
    const baseUrl = `http://localhost:${process.env.SHARED_SERVER_PORT}`;
    const names = ["a.mmd", "last-opened-readers-with-a-long-name.mmd"];
    writeNamedDiagrams(names);
    const diagramUrls = buildDiagramUrls(baseUrl, names);
    const fullReplies = buildFullReplies(names);
    await (await fetch(diagramUrls[0])).text();
    // Step: four loops read the named diagrams and four loops read the last-opened reply, at the same time.
    const state: LastOpenedReadState = { endTime: Date.now() + getReadMilliseconds(), replyCount: 0, wrongReplies: [] };
    await readAllAtSameTime(baseUrl, diagramUrls, fullReplies, state);
    // Step: later test files see no diagram and no last-opened file from this test.
    removeNamedDiagrams(names);
    // Step: each reply is a full reply; the first wrong one shows its status and body.
    console.log("replies", state.replyCount, "wrong", state.wrongReplies.length, state.wrongReplies[0]?.slice(0, 3000));
    assert.equal(state.wrongReplies.length, 0);
}

// Each GET of a named diagram writes the last-opened file while pages read it.
test("test_a_reader_gets_only_a_full_last_opened_reply_while_named_diagrams_are_read", { timeout: 60_000 }, executeLastOpenedReadersTest);
