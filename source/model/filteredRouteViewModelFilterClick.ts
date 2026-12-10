function collectClicksBeforePlace(clickedIds: string[], routeIds: string[], nodePlace: number): string[] {
    const keptIds: string[] = [];
    let place = -1;
    for (const clickedId of clickedIds) {
        place = routeIds.indexOf(clickedId, place + 1);
        if (place >= nodePlace)
            break;
        keptIds.push(clickedId);
    }
    return keptIds;
}

// The click list after a click; a click on the drawn route drops the clicks from that place on.
export function addFilterClick(clickedIds: string[], routeIds: string[], nodeId: string): string[] {
    if (clickedIds[clickedIds.length - 1] === nodeId)
        return clickedIds;
    const nodePlace = routeIds.indexOf(nodeId);
    if (nodePlace === -1)
        return [...clickedIds, nodeId];
    const keptIds = collectClicksBeforePlace(clickedIds, routeIds, nodePlace);
    return [...keptIds, nodeId];
}
