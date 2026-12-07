import { classesCloseBtn, classesDialog, classesError, classesList, classesMenuBtn, classesNewBtn, codeBox } from '../../app/dom.ts';
// import { setEditorActionPromise } from '../../model/editor-metadata.ts';
import { setEditorActionPromise } from './editor-actions.ts';
// import { removeClass, renameClass, setClassColors, setClassLevelColor } from './class-defs.ts';
import { removeClass, renameClass, setClassColors, setClassLevelColor, setClassLevelsToggle } from './class-defs.ts';
import { parseClassDefs } from '../../model/class-lines.ts';
import { findClassNameProblem } from '../../model/classNameRules.ts';
import type { LevelColorKey } from '../../model/class-lines.ts';
import { openClassEditor } from './editorClassEvents.ts';
import { renderClassesDialog } from '../../views/classes-window/editorClassesRender.ts';

function openClassesDialog() {
    document.getElementById('fileMenu')!.removeAttribute('open');
    renderClassesDialog();
    classesDialog.showModal();
}

function closeClassesDialog() {
    classesDialog.close();
}

function openNewClassEditor() {
    openClassEditor(null);
}

function updateClassFromRow(event: Event) {
    const row = (event.target as HTMLElement).closest<HTMLElement>('.classes-row');
    if (!row)
        return;
    const name = row.dataset.className!;
    const target = event.target as HTMLInputElement;
    const levelColorKey = target.dataset.levelKey as LevelColorKey | undefined;
    if (levelColorKey) {
        setEditorActionPromise(setClassLevelColor(name, levelColorKey, target.value).finally(renderClassesDialog));
        return;
    }
    updateClassFromLevelsInput(row, target, name);
}

function updateClassFromLevelsInput(row: HTMLElement, target: HTMLInputElement, name: string) {
    const isLevelsInput = target.matches('.classes-levels input');
    if (isLevelsInput) {
        setEditorActionPromise(setClassLevelsToggle(name, target.checked).finally(renderClassesDialog));
        return;
    }
    updateClassFromColorInput(row, target, name);
}

function updateClassFromColorInput(row: HTMLElement, target: HTMLInputElement, name: string) {
    const isFillInput = target.classList.contains('classes-fill');
    const isStrokeInput = target.classList.contains('classes-stroke');
    const isColorInput = isFillInput ? true : isStrokeInput;
    if (isColorInput) {
        const fill = row.querySelector<HTMLInputElement>('.classes-fill')!.value;
        const stroke = row.querySelector<HTMLInputElement>('.classes-stroke')!.value;
        setEditorActionPromise(setClassColors(name, fill, stroke).finally(renderClassesDialog));
        return;
    }
    updateClassNameFromInput(row, target, name);
}

function updateClassNameFromInput(row: HTMLElement, target: HTMLInputElement, name: string) {
    const isNameInput = target.classList.contains('classes-name');
    if (!isNameInput)
        return;
    const newName = target.value.trim();
    const isNameBlank = !newName;
    const isNameUnchanged = newName === name;
    const isNameUnusable = isNameBlank ? true : isNameUnchanged;
    if (isNameUnusable) {
        target.value = name;
        return;
    }
    renameClassWhenNameIsValid(row, target, name, newName);
}

function renameClassWhenNameIsValid(row: HTMLElement, target: HTMLInputElement, name: string, newName: string) {
    const nameProblem = findClassNameProblem(newName);
    if (nameProblem) {
        row.nextElementSibling!.textContent = nameProblem;
        target.value = name;
        return;
    }
    const isNameTaken = isClassNameTaken(newName);
    if (isNameTaken) {
        classesError.textContent = `Class "${newName}" already exists.`;
        target.value = name;
        return;
    }
    setEditorActionPromise(renameClass(name, newName).finally(renderClassesDialog));
}

function isClassNameTaken(newName: string) {
    for (const def of parseClassDefs(codeBox.value)) {
        const isSameName = def.name === newName;
        if (isSameName)
            return true;
    }
    return false;
}

// The reason shows under the row while the user types a new name.
function renderRenameProblem(event: Event) {
    const input = event.target as HTMLInputElement;
    const isNameInput = input.classList.contains('classes-name');
    if (!isNameInput)
        return;
    const name = input.value.trim();
    input.closest('.classes-row')!.nextElementSibling!.textContent = name ? findClassNameProblem(name) : null;
}

function removeClassFromRow(event: MouseEvent) {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('.classes-delete');
    if (!button)
        return;
    const name = button.closest<HTMLElement>('.classes-row')!.dataset.className!;
    setEditorActionPromise(removeClass(name).finally(renderClassesDialog));
}

// ponytail: a class static field runs on import, so editor-events.ts still binds these listeners by importing this file.
class ClassesDialogEvents {
    private static instance = new ClassesDialogEvents();
    private constructor() {
        classesMenuBtn.addEventListener('click', openClassesDialog);
        classesCloseBtn.addEventListener('click', closeClassesDialog);
        classesNewBtn.addEventListener('click', openNewClassEditor);
        classesList.addEventListener('change', updateClassFromRow);
        classesList.addEventListener('input', renderRenameProblem);
        classesList.addEventListener('click', removeClassFromRow);
    }
}
