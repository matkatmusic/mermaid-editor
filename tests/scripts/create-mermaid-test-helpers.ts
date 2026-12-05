import ts from "typescript";
import type { WalkContext, WalkOutcome } from "../../scripts/create-mermaid/walk-types.ts";

export function parseStatements(source: string): readonly ts.Statement[] {
    return ts.createSourceFile("t.ts", source, ts.ScriptTarget.Latest, true).statements;
}

export function createWalkContext(): WalkContext {
    return { importMap: new Map(), totalCounts: new Map(), runningCounts: new Map() };
}

export function createWalkOutcome(entryBoxId: string): WalkOutcome {
    return { boxLines: [], edgeLines: [], openPaths: [[entryBoxId]], firstBoxId: null, exitIds: [], callSites: [] };
}
