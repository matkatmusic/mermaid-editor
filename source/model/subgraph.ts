// import { trimEditorQuotes } from './editorParse.ts';
// import { listSubgraphIds, trimEditorQuotes } from './editorParse.ts';
import { parseSubgraphLine } from './editorSubgraphLine.ts';
import { trimEditorQuotes } from './editorLabelText.ts';

// export const SUBGRAPH_PREFIX = 'SG_';
export function getSubgraphPrefix(): string {
    return 'SG_';
}

export interface Subgraph {
    id: string;
    // The title without quotes. A line with no [title] uses the id.
    label: string;
    lineIndex: number;
}

// const SUBGRAPH_LINE_RE =/^\s*subgraph\s+([A-Za-z0-9_]+)\s*(?:\[(.*)\])?\s*$/;
export function findSubgraph(lines: string[], id: string): Subgraph | undefined {
    for (const [lineIndex, line] of lines.entries()) {
        // const match = line.match(SUBGRAPH_LINE_RE);
        // if (!match)
        //     continue;
        // if (match[1] !== id)
        //     continue;
        // const label = match[2] === undefined ? id : trimEditorQuotes(match[2]);
        const subgraphLine = parseSubgraphLine(line);
        if (!subgraphLine)
            continue;
        if (subgraphLine.id !== id)
            continue;
        const label = subgraphLine.title === undefined ? id : trimEditorQuotes(subgraphLine.title);
        return { id, label, lineIndex };
    }
    return undefined;
}

export function buildSubgraphTitledSource(lines: string[], subgraph: Subgraph, label: string) {
    // A title with one of these characters needs quotes, or Mermaid refuses the line.
    const needsQuotesPattern = /[()\[\]{}|<>]/;
    const labelNeedsQuotes = needsQuotesPattern.test(label);
    const quotedLabel = labelNeedsQuotes ? `"${label}"` : label;
    const title = label ? ` [${quotedLabel}]` : '';
    const indent = lines[subgraph.lineIndex].match(/^\s*/)![0];
    const newLines = lines.slice();
    newLines[subgraph.lineIndex] = `${indent}subgraph ${subgraph.id}${title}`;
    return newLines.join('\n');
}
