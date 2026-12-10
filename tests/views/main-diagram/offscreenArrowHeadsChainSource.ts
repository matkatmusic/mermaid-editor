function buildBlockIds(blockCount: number): string[] {
    const ids: string[] = [];
    for (let index = 0; index < blockCount; index++)
        ids.push(`B_N${index}`);
    return ids;
}

// Each block gets a size line, so the chain is tall enough to scroll.
export function buildChainSourceWithBackEdge(blockCount: number, backEdgeTargetIndex: number): string {
    const ids = buildBlockIds(blockCount);
    const lines = ["flowchart TD"];
    for (const id of ids)
        lines.push(`  ${id}["Block ${id}"]`);
    lines.push(`  ${ids.join(" --> ")}`);
    lines.push(`  ${ids[ids.length - 1]} --> ${ids[backEdgeTargetIndex]}`);
    for (const id of ids)
        lines.push(`%% ==props==: {"blockId":"${id}","width":160,"height":72}`);
    return lines.join("\n");
}

// A chain of blocks with an edge from the last block back to the first.
export function buildChainSource(blockCount: number) {
    return buildChainSourceWithBackEdge(blockCount, 0);
}
