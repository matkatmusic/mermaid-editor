import type { EditorNode } from '../../model/editor-types.ts';
import { classPickerBtn, classPickerLabel, classPickerList, classPickerSwatch, codeBox } from '../../app/dom.ts';
import { parseClassDefs } from '../../model/class-lines.ts';
import { findClassDef, findClassOfNode } from '../../model/class-lookup.ts';

// A block or a subgraph: the picker needs only the id.
// export function renderClassPicker(node: EditorNode) {
export function renderClassPicker(node: Pick<EditorNode, 'id'>) {
    const source = codeBox.value;
    const className = findClassOfNode(source, node.id);
    const def = className ? findClassDef(source, className) : undefined;
    classPickerBtn.dataset.nodeId = node.id;
    classPickerLabel.textContent = className ?? '(none)';
    classPickerSwatch.style.background = def ? def.fill : 'transparent';
    classPickerSwatch.style.borderColor = def ? def.stroke : '#999';
    const rows = buildClassPickerRows(source);
    rows.push('<button type="button" class="class-picker-row" data-class-new>new...</button>');
    classPickerList.innerHTML = rows.join('');
    classPickerList.hidden = true;
    addClassPickerListeners();
}

// One row for each class and the "(none)" row: both class pickers show these rows.
export function buildClassPickerRows(source: string) {
    const rows: string[] = [];
    for (const classDef of parseClassDefs(source))
        rows.push(`<button type="button" class="class-picker-row" data-class-name="${classDef.name}"><span class="class-swatch" style="background:${classDef.fill};border-color:${classDef.stroke}"></span>${classDef.name}</button>`);
    rows.push('<button type="button" class="class-picker-row" data-class-none>(none)</button>');
    return rows;
}

// function placeClassPickerListInsideWindow() {
export function setClassPickerListPositionInsideWindow(classPickerBtn: HTMLElement, classPickerList: HTMLElement) {
    classPickerList.style.maxHeight = 'none';
    const listHeight = classPickerList.scrollHeight + 2;
    const buttonRect = classPickerBtn.getBoundingClientRect();
    const spaceAbove = buttonRect.top - 8;
    const spaceBelow = window.innerHeight - buttonRect.bottom - 8;
    let opensUpward = spaceAbove >= spaceBelow;
    if (listHeight <= spaceAbove)
        opensUpward = true;
    classPickerList.style.top = opensUpward ? 'auto' : '100%';
    classPickerList.style.bottom = opensUpward ? '100%' : 'auto';
    classPickerList.style.maxHeight = `${Math.max(opensUpward ? spaceAbove : spaceBelow, 0)}px`;
}
function toggleClassPickerList() {
    classPickerList.hidden = !classPickerList.hidden;
    if (!classPickerList.hidden)
    // placeClassPickerListInsideWindow();
        setClassPickerListPositionInsideWindow(classPickerBtn, classPickerList);
}
function clearClassPickerOnOutsideClick(event: MouseEvent) {
    const insidePicker = (event.target as HTMLElement).closest('#classPicker');
    if (!insidePicker)
        classPickerList.hidden = true;
}
// Adding the same listener function twice is ignored, so each render may call this.
function addClassPickerListeners() {
    classPickerBtn.addEventListener('click', toggleClassPickerList);
    document.addEventListener('click', clearClassPickerOnOutsideClick);
}
