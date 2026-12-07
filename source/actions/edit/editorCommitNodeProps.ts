import { applyEditorSource, appendEditorAction } from './editorActions.ts';
import { getState } from '../../app/state.ts';
import { replaceDeclarationInLine } from '../../model/sourceEditIds.ts';
import { decodeLabelLineBreaks, encodeLabelLineBreaks } from '../../model/editorLabelText.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { nodeLevelSelect, nodeNotesInput } from '../../app/dom.ts';
import { buildSourceWithNodeProps } from '../../model/nodeProps.ts';
import { buildSourceWithoutNodeSize } from '../../model/nodeSizeLines.ts';

// Rewrites only this decision's declaration between Q_X{{"text"}} (hexagon) and Q_X{"text"} (diamond); the text, class lines and edges stay.
export function updateDecisionShape(id: string | null, isHexagon: boolean) {
    if (!id)
        return;
    async function applyDecisionShapeUpdate() {
        const graph = getEditorGraph();
        const node = graph.nodes.get(id!);
        if (!node)
            return;
        const newToken = isHexagon ? `${id}{{"${node.label}"}}` : `${id}{"${node.label}"}`;
        const lines = graph.lines.with(node.lineIndex, replaceDeclarationInLine(graph.lines[node.lineIndex], id!, newToken));
        const newSource = lines.join('\n');
        // A diamond has no size, so its size line goes in the same edit.
        await applyEditorSource(isHexagon ? newSource : buildSourceWithoutNodeSize(newSource, id!));
    }
    appendEditorAction(applyDecisionShapeUpdate);
}

export function updateNodeNote(id = getState().selectedEditorNodeId, text = nodeNotesInput.value.trim()) {
    if (!id)
        return;
    async function applyNodeNoteUpdate() {
        const graph = getEditorGraph();
        const node = graph.nodes.get(id!);
        if (!node)
            return;
        const isNoteUnchanged = decodeLabelLineBreaks(node.note) === text;
        if (isNoteUnchanged)
            return;
        await applyEditorSource(buildSourceWithNodeProps(graph.lines.join('\n'), node.id, { note: text ? encodeLabelLineBreaks(text, node.note) : undefined }));
    }
    appendEditorAction(applyNodeNoteUpdate);
}

// An empty choice is "none": the props line then has no level.
export function updateNodeLevel(id = getState().selectedEditorNodeId, choice = nodeLevelSelect.value) {
    if (!id)
        return;
    async function applyNodeLevelUpdate() {
        const graph = getEditorGraph();
        const node = graph.nodes.get(id!);
        if (!node)
            return;
        const level = choice ? Number(choice) : undefined;
        await applyEditorSource(buildSourceWithNodeProps(graph.lines.join('\n'), node.id, { level }));
    }
    appendEditorAction(applyNodeLevelUpdate);
}
