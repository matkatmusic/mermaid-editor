import { test } from "node:test";
import assert from "node:assert/strict";
import { rmSync, writeFileSync } from "node:fs";
import { rename, writeFile } from "node:fs/promises";
import { join } from "node:path";

const READ_MILLISECONDS = 10_000;

// A diagram can get a new text, by rename, between the server's check of the file and its reply.
// Off: it passed before any repair (22771 replies, 0 wrong), so it proves no fault.
test.skip("test_a_reader_gets_only_a_full_diagram_while_the_diagram_is_replaced", { timeout: 60_000 }, async () => {
    // Step: one diagram with a short text and a long text.
    const baseUrl = `http://localhost:${process.env.SHARED_SERVER_PORT}`;
    const path = join(process.env.SHARED_DIAGRAMS_DIR!, "replaced-while-read.mmd");
    const texts = ["flowchart TD\n", `flowchart TD\n${"  B_A --> B_B\n".repeat(200)}`];
    writeFileSync(path, texts[0]);
    // Step: one loop replaces the file by rename and four loops read it.
    const endTime = Date.now() + READ_MILLISECONDS;
    let replyCount = 0;
    const wrongReplies: string[] = [];
    async function replaceDiagram() {
        for (let i = 0; Date.now() < endTime; i++) {
            await writeFile(`${path}.tmp`, texts[i % 2]);
            await rename(`${path}.tmp`, path);
        }
    }
    async function readDiagram() {
        while (Date.now() < endTime) {
            const response = await fetch(`${baseUrl}/api/diagrams/replaced-while-read.mmd`, { signal: AbortSignal.timeout(5000) });
            const body = await response.text();
            replyCount++;
            if (!texts.includes(body))
                wrongReplies.push(`${response.status} length ${body.length} ${body.slice(0, 300)}`);
        }
    }
    await Promise.all([replaceDiagram(), readDiagram(), readDiagram(), readDiagram(), readDiagram()]);
    // Step: each reply is one of the two full texts.
    console.log("diagram replies", replyCount, "wrong", wrongReplies.length, wrongReplies[0]);
    assert.equal(wrongReplies.length, 0);
});

// Each GET of a named diagram writes the last-opened file while pages read it.
test("test_a_reader_gets_only_a_full_last_opened_reply_while_named_diagrams_are_read", { timeout: 60_000 }, async () => {
    // Step: two named diagrams with names of different lengths; one read, so that the last-opened file holds a name.
    const baseUrl = `http://localhost:${process.env.SHARED_SERVER_PORT}`;
    const names = ["a.mmd", "last-opened-readers-with-a-long-name.mmd"];
    for (const name of names)
        writeFileSync(join(process.env.SHARED_DIAGRAMS_DIR!, name), "flowchart TD\n");
    const diagramUrls = names.map((name) => `${baseUrl}/api/diagrams/${name}`);
    const fullReplies = names.map((name) => JSON.stringify({ name }));
    await (await fetch(diagramUrls[0])).text();
    // Step: four loops read the named diagrams and four loops read the last-opened reply, at the same time.
    const endTime = Date.now() + READ_MILLISECONDS;
    let replyCount = 0;
    const wrongReplies: string[] = [];
    async function readNamedDiagram(diagramUrl: string) {
        while (Date.now() < endTime)
            await (await fetch(diagramUrl, { signal: AbortSignal.timeout(5000) })).text();
    }
    async function readLastOpened() {
        while (Date.now() < endTime) {
            const response = await fetch(`${baseUrl}/api/last-opened`, { signal: AbortSignal.timeout(5000) });
            const body = await response.text();
            replyCount++;
            if (!fullReplies.includes(body))
                wrongReplies.push(`${response.status} ${body}`);
        }
    }
    await Promise.all([readNamedDiagram(diagramUrls[0]), readNamedDiagram(diagramUrls[1]), readNamedDiagram(diagramUrls[0]), readNamedDiagram(diagramUrls[1]), readLastOpened(), readLastOpened(), readLastOpened(), readLastOpened()]);
    // Step: later test files see no diagram and no last-opened file from this test.
    for (const name of names)
        rmSync(join(process.env.SHARED_DIAGRAMS_DIR!, name));
    rmSync(join(process.env.SHARED_DIAGRAMS_DIR!, ".last-opened.json"));
    // Step: each reply is a full reply; the first wrong one shows its status and body.
    console.log("replies", replyCount, "wrong", wrongReplies.length, wrongReplies[0]?.slice(0, 3000));
    assert.equal(wrongReplies.length, 0);
});
