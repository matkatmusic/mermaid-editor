import type ts from "typescript";

export interface StatementRecord {
    baseId: string;
    label: string;
}

export interface Chain {
    topBox: { id: string; label: string } | null;
    statements: readonly ts.Node[];
}

export interface WalkContext {
    importMap: Map<string, string>;
    totalCounts: Map<string, number>;
    runningCounts: Map<string, number>;
}

export interface CallSite {
    callSiteId: string;
    callee: string;
}

export interface WalkOutcome {
    boxLines: string[];
    edgeLines: string[];
    openPaths: string[][];
    firstBoxId: string | null;
    exitIds: string[];
    callSites: CallSite[];
}
