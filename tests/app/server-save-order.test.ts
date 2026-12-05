import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeFileByRename } from "../../source/app/server-save.ts";

async function saveAndRecordFinish(path: string, saveNumber: number, finishedSaves: number[]) {
    await writeFileByRename(path, `save ${saveNumber}\n`);
    finishedSaves.push(saveNumber);
}

// Saves of one file must not overlap: a rename during a second save's copy makes that copy fail.
async function assertSavesOfOneFileRunOneAfterTheOther() {
    const path = join(mkdtempSync(join(tmpdir(), "save-order-")), "ordered.mmd");
    writeFileSync(path, "flowchart TD\n");
    // Step: start many saves of one file at the same time.
    const finishedSaves: number[] = [];
    const startedSaves: number[] = [];
    const pendingSaves: Promise<void>[] = [];
    for (let saveNumber = 0; saveNumber < 40; saveNumber++) {
        startedSaves.push(saveNumber);
        pendingSaves.push(saveAndRecordFinish(path, saveNumber, finishedSaves));
    }
    await Promise.all(pendingSaves);
    // Step: saves finish in start order, and the file holds the last save.
    assert.deepEqual(finishedSaves, startedSaves);
    assert.equal(readFileSync(path, "utf8"), "save 39\n");
}
test("test_saves_of_one_file_run_one_after_the_other", assertSavesOfOneFileRunOneAfterTheOther);

async function assertASaveRunsAfterAFailedSaveOfTheSameFile() {
    const path = join(mkdtempSync(join(tmpdir(), "save-after-failure-")), "refused.mmd");
    writeFileSync(path, "flowchart TD\n");
    // Step: a save of a read-only file fails, and its caller gets the error.
    chmodSync(path, 0o444);
    const refusedSave = writeFileByRename(path, "first\n");
    await assert.rejects(refusedSave);
    // Step: the file can be written again, and the next save works.
    chmodSync(path, 0o644);
    await writeFileByRename(path, "second\n");
    assert.equal(readFileSync(path, "utf8"), "second\n");
}
test("test_a_save_runs_after_a_failed_save_of_the_same_file", { timeout: 10_000 }, assertASaveRunsAfterAFailedSaveOfTheSameFile);
