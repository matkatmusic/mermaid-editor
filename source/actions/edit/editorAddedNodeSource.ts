import { codeBox } from '../../app/dom.ts';
import { getState } from '../../app/state.ts';
import { buildSourceWithAddedNodeClasses, buildSourceWithDefaultClassDefs, listMissingDefaultClassNames } from '../../model/addedNodeClasses.ts';
import { MissingClassDefsAnswer, openMissingClassDefsDialog } from '../../views/inspector/missingClassDefsDialog.ts';
import { applyEditorSource } from './editorActions.ts';

async function buildSourceAfterAsking(sourceBefore: string, sourceAfter: string, missingNames: string[]) {
    const answer = await openMissingClassDefsDialog(missingNames);
    if (answer === MissingClassDefsAnswer.Yes)
        return buildSourceWithAddedNodeClasses(sourceBefore, buildSourceWithDefaultClassDefs(sourceAfter, missingNames));
    if (answer === MissingClassDefsAnswer.DoNotAskAgain)
        getState().isDefaultClassDefPromptDisabled = true;
    return sourceAfter;
}

async function buildSourceWithClassesOfAddedNodes(sourceBefore: string, sourceAfter: string) {
    const missingNames = listMissingDefaultClassNames(sourceAfter);
    if (missingNames.length === 0)
        return buildSourceWithAddedNodeClasses(sourceBefore, sourceAfter);
    const isPromptDisabled = getState().isDefaultClassDefPromptDisabled;
    if (isPromptDisabled)
        return sourceAfter;
    return buildSourceAfterAsking(sourceBefore, sourceAfter, missingNames);
}

// One apply call keeps the new nodes, their classes and the added classDefs in one undo step.
export async function applyAddedNodeSource(sourceAfter: string) {
    const source = await buildSourceWithClassesOfAddedNodes(codeBox.value, sourceAfter);
    await applyEditorSource(source);
}
