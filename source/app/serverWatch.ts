// import { watch } from "node:fs";
// import { watch, type FSWatcher } from "node:fs";
// import { renameSync, watch, type FSWatcher } from "node:fs";
// import { renameSync, statSync } from "node:fs";
import { statSync, type Stats } from "node:fs";

type FileFacts = Stats;

interface WatchState {
    path: string;
    // undefined: the file is missing, and that is already reported.
    lastFacts: FileFacts | undefined;
    reportChange: () => void;
}

function isSameFileFacts(facts: FileFacts, lastFacts: FileFacts): boolean {
    const isSameWriteTime = facts.mtimeMs === lastFacts.mtimeMs;
    const isSameSize = facts.size === lastFacts.size;
    const isSameFile = facts.ino === lastFacts.ino;
    return isSameWriteTime && isSameSize && isSameFile;
}

function reportMissingFile(state: WatchState) {
    if (state.lastFacts) {
        state.lastFacts = undefined;
        state.reportChange();
    }
}

function reportNewFacts(state: WatchState) {
    const facts = statSync(state.path, { throwIfNoEntry: false });
    // An editor that saves by rename can leave the file missing for a moment.
    if (!facts) {
        reportMissingFile(state);
        return;
    }
    if (state.lastFacts) {
        const isUnchanged = isSameFileFacts(facts, state.lastFacts);
        if (isUnchanged)
            return;
    }
    state.lastFacts = facts;
    state.reportChange();
}

// fs.watch drops a waiting change when another watch starts or closes, so compare the file facts on a timer.
export function registerFileChangeReporter(path: string, reportChange: () => void) {
    const pollMilliseconds = 100;
    const state: WatchState = { path, lastFacts: statSync(path), reportChange };
    const timer = setInterval(reportNewFacts, pollMilliseconds, state);
    return () => clearInterval(timer);
}
