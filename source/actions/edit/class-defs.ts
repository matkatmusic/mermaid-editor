import { codeBox } from '../../app/dom.ts';
import { applyEditorSource } from './editor-actions.ts';
// import { buildSourceWithAssignedClass, buildSourceWithClassColors, buildSourceWithClassLevelColor, buildSourceWithCreatedClass, buildSourceWithDeletedClass, buildSourceWithRenamedClass } from '../../model/class-source.ts';
import { buildSourceWithAssignedClass } from '../../model/class-assignment.ts';
import { buildSourceWithClassColors, buildSourceWithClassLevelColor, buildSourceWithClassLevelsToggle } from '../../model/class-def-styles.ts';
import { buildSourceWithCreatedClass, buildSourceWithDeletedClass, buildSourceWithRenamedClass } from '../../model/class-def-lines.ts';
import type { LevelColorKey } from '../../model/class-lines.ts';

export async function setNodeClass(nodeId: string, className: string | null) {
    await applyEditorSource(buildSourceWithAssignedClass(codeBox.value, nodeId, className));
}

export async function createClass(name: string, fill: string, stroke: string) {
    await applyEditorSource(buildSourceWithCreatedClass(codeBox.value, name, fill, stroke));
}

export async function setClassColors(name: string, fill: string, stroke: string) {
    await applyEditorSource(buildSourceWithClassColors(codeBox.value, name, fill, stroke));
}

export async function setClassLevelColor(name: string, key: LevelColorKey, color: string) {
    await applyEditorSource(buildSourceWithClassLevelColor(codeBox.value, name, key, color));
}

export async function setClassLevelsToggle(name: string, isOn: boolean) {
    await applyEditorSource(buildSourceWithClassLevelsToggle(codeBox.value, name, isOn));
}

export async function renameClass(oldName: string, newName: string) {
    await applyEditorSource(buildSourceWithRenamedClass(codeBox.value, oldName, newName));
}

export async function removeClass(name: string) {
    await applyEditorSource(buildSourceWithDeletedClass(codeBox.value, name));
}
