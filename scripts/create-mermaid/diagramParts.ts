import { convertLabelToEscapedText } from "./statementIds.ts";
import { buildStatementsOutcome } from "./walkStatements.ts";
import type { CallSite, Chain, WalkContext } from "./walkTypes.ts";

interface FunctionExit {
    entryId: string;
    exitIds: string[];
}

export interface DiagramParts {
    boxLines: string[];
    edgeLines: string[];
    functionExits: Map<string, FunctionExit>;
    funcDeclIds: Set<string>;
    allCallSites: CallSite[];
}

function collectFallThroughExits(openPaths: string[][], startId: string, edgeLines: string[]): string[] {
    const fallThroughExits: string[] = [];
    for (const path of openPaths) {
        if (path.length >= 2) {
            edgeLines.push(path.join(" --> "));
        }
        const last = path[path.length - 1];
        if (last !== undefined) {
            if (last !== startId) {
                fallThroughExits.push(last);
            }
        }
    }
    return fallThroughExits;
}

function addTopBoxToParts(topBox: { id: string; label: string }, parts: DiagramParts): void {
    parts.boxLines.push(`${topBox.id}["${convertLabelToEscapedText(topBox.label)}"]`);
    parts.funcDeclIds.add(topBox.id);
}

export function addChainToParts(chain: Chain, fileBoxId: string, ctx: WalkContext, parts: DiagramParts): void {
    const topBox = chain.topBox;
    const startId = topBox !== null ? topBox.id : fileBoxId;
    if (topBox !== null) {
        addTopBoxToParts(topBox, parts);
    }
    const outcome = buildStatementsOutcome([[startId]], chain.statements, ctx);
    parts.boxLines.push(...outcome.boxLines);
    parts.edgeLines.push(...outcome.edgeLines);
    const fallThroughExits = collectFallThroughExits(outcome.openPaths, startId, parts.edgeLines);
    parts.allCallSites.push(...outcome.callSites);
    if (topBox !== null) {
        parts.functionExits.set(topBox.id.slice(2), { entryId: topBox.id, exitIds: [...outcome.exitIds, ...fallThroughExits] });
    }
}

function addCallSiteEdges(site: CallSite, target: FunctionExit, edgeLines: string[]): void {
    edgeLines.push(`${site.callSiteId} --> ${target.entryId}`);
    for (const exitId of target.exitIds) {
        if (exitId !== site.callSiteId) {
            edgeLines.push(`${exitId} --> ${site.callSiteId}`);
        }
    }
}

// Wire each same-file call: into the callee, and from each callee exit back to the call site.
export function addSameFileCallEdges(parts: DiagramParts): void {
    for (const site of parts.allCallSites) {
        const target = parts.functionExits.get(site.callee);
        if (target === undefined) {
            continue;
        }
        // Bare single call: its box id already equals the entry box, so skip to avoid a self-loop.
        if (site.callSiteId === target.entryId) {
            continue;
        }
        addCallSiteEdges(site, target, parts.edgeLines);
    }
}
