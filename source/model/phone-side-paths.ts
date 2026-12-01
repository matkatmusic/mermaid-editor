import type { Edge } from './editor-types.ts';
import type { Row } from './phone-render.ts';

// Every node with an arrow into nodeId, in the order the edges list them.
export function listParentIds(nodeId: string, edges: Edge[]) {
    const parentIds = new Set<string>();
    for (const [from, to] of edges) {
        if (to === nodeId)
            parentIds.add(from);
    }
    return [...parentIds];
}

// Every node the phone rows show, with each choice button.
export function listShownIds(rows: Row[]) {
    const shownIds = new Set<string>();
    for (const row of rows) {
        shownIds.add(row.id);
        if (row.status !== 'past')
            continue;
        shownIds.add(row.chosenChoiceId);
        for (const choiceId of row.declinedChoiceIds)
            shownIds.add(choiceId);
    }
    return shownIds;
}

// The node the phone walk came from, when it walks from previousRow to nodeId.
export function findMainParentId(previousRow: Row | undefined, nodeId: string) {
    if (!previousRow)
        return undefined;
    if (previousRow.status !== 'past')
        return previousRow.id;
    if (previousRow.chosenChoiceId === nodeId)
        return previousRow.id;
    return previousRow.chosenChoiceId;
}

// The nodes of one side path, top first. It follows the first parent that is not on screen yet.
export function listSidePath(parentId: string, edges: Edge[], shownIds: Set<string>) {
    const sidePath: string[] = [];
    const seenIds = new Set(shownIds);
    let nodeId: string | undefined = parentId;
    while (nodeId !== undefined) {
        if (seenIds.has(nodeId))
            break;
        seenIds.add(nodeId);
        sidePath.unshift(nodeId);
        nodeId = listParentIds(nodeId, edges).find((id) => !seenIds.has(id));
    }
    return sidePath;
}
