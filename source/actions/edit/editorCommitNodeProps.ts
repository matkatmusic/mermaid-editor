import { applyEditorSource, appendEditorAction } from './editorActions.ts';
// import { state } from '../../app/state.ts';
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

// export function updateNodeNote(id = state.selectedEditorNodeId, text = nodeNotesInput.value.trim()) {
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
        // const oldCount = node.note ? node.note.split('\n').length : 0;
        // const lines = graph.lines.slice();
        // const indent = lines[node.lineIndex].match(/^\s*/)![0];
        // const newNoteLines = text ? [`${indent}${NOTE_PREFIX} ${encodeLabelLineBreaks(text, node.note)}`] : [];
        // lines.splice(node.lineIndex - oldCount, oldCount, ...newNoteLines);
        // const indent = graph.lines[node.lineIndex].match(/^\s*/)![0];
        // const lines: string[] = [];
        // for (let lineIndex = 0; lineIndex < graph.lines.length; lineIndex++) {
        //   const isDeclarationLine = lineIndex === node.lineIndex;
        //   if (isDeclarationLine && text)
        //     lines.push(`${indent}${buildNoteLine(node.id, encodeLabelLineBreaks(text, node.note))}`);
        //   const isOldNoteOfNode = parseNoteLine(graph.lines[lineIndex])?.id === node.id;
        //   if (!isOldNoteOfNode)
        //     lines.push(graph.lines[lineIndex]);
        // }
        await applyEditorSource(buildSourceWithNodeProps(graph.lines.join('\n'), node.id, { note: text ? encodeLabelLineBreaks(text, node.note) : undefined }));
    }
    appendEditorAction(applyNodeNoteUpdate);
}

// An empty choice is "none": the props line then has no level.
// export function updateNodeLevel(id = state.selectedEditorNodeId, choice = nodeLevelSelect.value) {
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
