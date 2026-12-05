import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerFileChangeReporter } from "./server-watch.ts";

function waitMilliseconds(milliseconds: number): Promise<void> {
    return new Promise(function waitForTimer(resolve) {
        setTimeout(resolve, milliseconds);
    });
}

function createWatchedFile(): { folder: string; path: string } {
    const folder = mkdtempSync(join(tmpdir(), "server-watch-"));
    const path = join(folder, "watched.mmd");
    writeFileSync(path, "one");
    return { folder, path };
}

function createChangeCounter() {
    const counter = {
        reportCount: 0,
        reportChange() {
            counter.reportCount++;
        },
    };
    return counter;
}

async function assertReportsNothingWhenUnchanged() {
    const { folder, path } = createWatchedFile();
    const counter = createChangeCounter();
    const stopWatching = registerFileChangeReporter(path, counter.reportChange);
    await waitMilliseconds(350);
    stopWatching();
    rmSync(folder, { recursive: true });
    assert.equal(counter.reportCount, 0);
}

async function assertReportsWhenContentChanges() {
    const { folder, path } = createWatchedFile();
    const counter = createChangeCounter();
    const stopWatching = registerFileChangeReporter(path, counter.reportChange);
    writeFileSync(path, "longer content");
    await waitMilliseconds(350);
    stopWatching();
    rmSync(folder, { recursive: true });
    assert.equal(counter.reportCount, 1);
}

async function assertReportsOnceWhenMissingAndOnceWhenBack() {
    const { folder, path } = createWatchedFile();
    const counter = createChangeCounter();
    const stopWatching = registerFileChangeReporter(path, counter.reportChange);
    renameSync(path, `${path}.moved`);
    await waitMilliseconds(350);
    assert.equal(counter.reportCount, 1);
    renameSync(`${path}.moved`, path);
    await waitMilliseconds(350);
    stopWatching();
    rmSync(folder, { recursive: true });
    assert.equal(counter.reportCount, 2);
}

async function assertStopsReportingAfterStop() {
    const { folder, path } = createWatchedFile();
    const counter = createChangeCounter();
    const stopWatching = registerFileChangeReporter(path, counter.reportChange);
    stopWatching();
    writeFileSync(path, "longer content");
    await waitMilliseconds(350);
    rmSync(folder, { recursive: true });
    assert.equal(counter.reportCount, 0);
}

// Scenario: a watched file that nobody touches causes no report.
test("test_watchFileChanges_reports_nothing_when_the_file_is_unchanged", assertReportsNothingWhenUnchanged);
// Scenario: new content with a new size is reported once.
test("test_watchFileChanges_reports_when_the_file_content_changes", assertReportsWhenContentChanges);
// Scenario: a missing file is reported once, and the return of the file is reported once.
test("test_watchFileChanges_reports_once_when_the_file_goes_missing_and_once_when_it_returns", assertReportsOnceWhenMissingAndOnceWhenBack);
// Scenario: a change after stopping is not reported.
test("test_watchFileChanges_stops_reporting_after_the_stop_function_runs", assertStopsReportingAfterStop);
