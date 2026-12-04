import { test } from "node:test";
import assert from "node:assert/strict";
import { splitTestFilesIntoGroups } from "./run-test-groups.ts";

test("test_splitTestFilesIntoGroups_puts_each_file_in_exactly_one_group", () => {
    const testFiles = ["a.test.ts", "b.test.ts", "c.test.ts", "d.test.ts", "e.test.ts"];
    // Step: split five files into three groups.
    const groups = splitTestFilesIntoGroups(testFiles, 3);
    // Step: the files go to the groups in turn, so no file is lost and no file runs two times.
    assert.deepEqual(groups, [["a.test.ts", "d.test.ts"], ["b.test.ts", "e.test.ts"], ["c.test.ts"]]);
});
