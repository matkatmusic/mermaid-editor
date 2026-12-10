import { codeBox } from '../app/dom.ts';
import type { Edge } from './editorTypes.ts';
import { appendChunkLines, appendStubLines, appendUnchosenLines, collectInitiallyHiddenIds } from './chunkSourceLines.ts';
import type { ChunkContext } from './chunkSourceLines.ts';


export function buildChunkSource(shown: Set<string>, siblings: string[], edges: Edge[]) {
    const initiallyHidden = collectInitiallyHiddenIds(shown, edges);
    const context: ChunkContext = { shown, siblings, edges, initiallyHidden };
    const lines: string[] = [];
    const keptPairs: Edge[] = [];
    for (const raw of codeBox.value.split('\n')) {
        const line = raw.trim();
        appendChunkLines(line, context, lines, keptPairs);
    }
    appendStubLines(lines, shown, keptPairs);
    appendUnchosenLines(lines, siblings);
    return lines.join('\n');
}
