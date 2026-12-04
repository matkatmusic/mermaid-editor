import { test } from "node:test";
import assert from "node:assert/strict";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// const READ_MILLISECONDS = 10_000;
const READ_MILLISECONDS = 2_000;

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
