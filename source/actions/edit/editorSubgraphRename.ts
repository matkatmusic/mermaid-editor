import { codeBox, nodeNameInput } from '../../app/dom.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { applyEditorSource, appendEditorAction } from './editorActions.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { validateSubgraphId, getSubgraphNamePart, type NameCheck } from '../../model/nodeName.ts';
// import { buildSubgraphRenamedSource, findSubgraph } from '../../model/subgraph.ts';
import { findSubgraph } from '../../model/subgraph.ts';
import { buildSubgraphRenamedSource } from '../../model/subgraphRename.ts';
import { buildSubgraphPrefixedSource, findSubgraphPrefixRenames } from '../../model/subgraphPrefix.ts';
import { renderNodeInspector } from '../../views/inspector/nodeInspector.ts';
import { renderNameCheck } from '../../views/inspector/nodeInspectorNameCheck.ts';
import { render } from '../../views/main-diagram/render.ts';
import { renameStateIds } from './editorRenameStateIds.ts';

// Part of every save: a subgraph id with no SG_ prefix gets it before the text is written.
export async function addSubgraphPrefixesToSaveText() {
    const state = getState();
    const oldSource = codeBox.value;
    const renames = findSubgraphPrefixRenames(oldSource.split('\n'));
    if (renames.size === 0)
        return;
    renameStateIds(renames);
    codeBox.value = buildSubgraphPrefixedSource(oldSource, renames);
    // The prefix joins this save's edit, so it is no undo step.
    if (state.editorHistory[state.editorHistoryIndex] === oldSource)
        state.editorHistory[state.editorHistoryIndex] = codeBox.value;
    // Before the draw ends, so that the Class list can not write the old id.
    renderNodeInspector();
    await render();
}

function resetSubgraphNameAfterError(oldId: string, check: NameCheck) {
    const state = getState();
    const isStillSelected = state.selectedSubgraphId === oldId;
    if (isStillSelected) {
        // nodeNameInput.value = oldId;
        nodeNameInput.value = getSubgraphNamePart(oldId);
        renderNameCheck(check);
    }
}

async function applySubgraphRename(oldId: string, newId: string) {
    const graph = getEditorGraph();
    const subgraph = findSubgraph(graph.lines, oldId);
    // An earlier commit (for example Enter, then the change event) already renamed this subgraph.
    if (!subgraph)
        return;
    // if (state.selectedSubgraphId === oldId)
    //     state.selectedSubgraphId = newId;
    renameStateIds(new Map([[oldId, newId]]));
    // await applyEditorSource(buildSubgraphRenamedSource(graph, oldId, newId));
    // // An unchanged name only adds the prefix, so the box keeps its title.
    // const isPrefixOnly = name === getSubgraphNamePart(oldId);
    // if (isPrefixOnly) {
    //     await applyEditorSource(buildSubgraphPrefixedSource(graph.lines.join('\n'), new Map([[oldId, newId]])));
    //     return;
    // }
    await applyEditorSource(buildSubgraphRenamedSource(graph, oldId, newId));
}

// Blur, Enter or Tab: a valid name renames the subgraph; an invalid name restores the old one.
export function renameSubgraphId(oldId: string, name: string) {
    const check = validateSubgraphId(getEditorGraph(), oldId, name);
    if ('error' in check) {
        resetSubgraphNameAfterError(oldId, check);
        return;
    }
    const newId = check.fullId;
    if (newId === oldId)
        return;
    async function renameChosenSubgraph() {
        await applySubgraphRename(oldId, newId);
    }
    appendEditorAction(renameChosenSubgraph);
}
