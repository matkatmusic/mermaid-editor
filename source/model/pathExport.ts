import { decodeLabelQuotes } from './editorLabelText.ts';
import { buildHistoryRows } from './phoneHistoryRows.ts';
import { buildPathSource } from './subsetSource.ts';
import type { EditorGraph } from './editorTypes.ts';
import type { Edge } from './editorTypes.ts';

// Node ids the phone history shows, in order; choices that were not taken are left out.
export function getChosenPathIds(edges: Edge[], graph: EditorGraph, answers: string[], startNodeId: string | null): string[] {
    const rows = buildHistoryRows(edges, graph, answers, startNodeId);
    const ids: string[] = [];
    for (const row of rows) {
        const isAlreadyListed = ids[ids.length - 1] === row.id;
        if (!isAlreadyListed)
            ids.push(row.id);
        const isAnsweredDecision = row.status === 'past';
        if (isAnsweredDecision)
            ids.push(row.chosenChoiceId);
    }
    return ids;
}

export function findNextPathFileName(baseName: string, existingNames: string[]): string {
    const escapedBaseName = baseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`^${escapedBaseName}-path-(\\d+)\\.mmd$`);
    let nextNumber = 0;
    for (const name of existingNames) {
        const match = name.match(pattern);
        if (!match)
            continue;
        const usedNumber = Number(match[1]);
        if (usedNumber >= nextNumber)
            nextNumber = usedNumber + 1;
    }
    return `${baseName}-path-${nextNumber}.mmd`;
}

function getPlainLabel(id: string, graph: EditorGraph) {
    return decodeLabelQuotes(graph.nodes.get(id)!.label.replace(/<br\s*\/?>/gi, ' ')) || id;
}

// One "%% question -> chosen answer" line per decision, for the top of the path file.
function buildDecisionComment(ids: string[], graph: EditorGraph): string[] {
    const lines = ['%% Decisions made:'];
    for (let i = 0; i + 1 < ids.length; i++) {
        const isDecision = graph.nodes.get(ids[i])!.kind === 'question';
        if (!isDecision)
            continue;
        lines.push(`%%   ${getPlainLabel(ids[i], graph)} -> ${getPlainLabel(ids[i + 1], graph)}`);
    }
    const hasNoDecisions = lines.length === 1;
    if (hasNoDecisions)
        lines.push('%%   none');
    return lines;
}

// Moved to subset-source.ts, which takes the source as an argument.
// // Copies each used classDef line verbatim, then one class line per class for the path's nodes.

export function buildChosenPathSource(ids: string[], graph: EditorGraph): string {
    return [...buildDecisionComment(ids, graph), buildPathSource(graph, ids)].join('\n');
}
