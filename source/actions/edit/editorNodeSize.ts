import { codeBox } from '../../app/dom.ts';
import { appendEditorAction, applyEditorSource } from './editor-actions.ts';
import { buildSourceWithNodeSize, buildSourceWithoutNodeSize } from '../../model/node-size-lines.ts';
import { getNodeProps } from '../../model/nodeProps.ts';
export function setNodeSize(id: string, width: number, height: number) {
    async function applyNodeSize() {
        await applyEditorSource(buildSourceWithNodeSize(codeBox.value, id, width, height));
    }
    appendEditorAction(applyNodeSize);
}
// Removes the size line so the block is automatic again. No size line means no history step.
export function resetNodeSize(id: string) {
    async function applyAutomaticSize() {
        // const hasSizeLine = codeBox.value.split('\n').some((line) => parseSizeLine(line)?.id === id);
        const hasSize = getNodeProps(codeBox.value.split('\n'), id).width !== undefined;
        if (!hasSize)
            return;
        await applyEditorSource(buildSourceWithoutNodeSize(codeBox.value, id));
    }
    appendEditorAction(applyAutomaticSize);
}
