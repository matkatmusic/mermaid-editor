import { SERVER_PORT } from "../../browserHarness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { dispatchNodeClick } from "../../editorHelpers.ts";

export function getLevelLine(): string {
    return '  %% ==props==: {"blockId":"B_PINK_THREE","level":3}';
}

export function getPinkLine(): string {
    return '  classDef pink fill:#f8c8c8,stroke:#c62828';
}

export function getBlueLine(): string {
    return '  classDef blue fill:#c8c8f8,stroke:#2828c6';
}

export function getOffPinkLine(): string {
    return `${getPinkLine()},levels:off`;
}

export function getPickedOffPinkLine(): string {
    return `${getPinkLine()},level1:#ffffff,level5:#000000,levels:off`;
}

function buildBody(pinkLine: string) {
    return [
        'flowchart TD',
        getLevelLine(),
        '  B_PINK_THREE["three"]',
        '  B_PINK_NONE["none"]',
        '  %% ==props==: {"blockId":"B_BLUE_THREE","level":3}',
        '  B_BLUE_THREE["three"]',
        '  B_PINK_THREE --> B_PINK_NONE',
        '  B_PINK_NONE --> B_BLUE_THREE',
        pinkLine,
        getBlueLine(),
        '  class B_PINK_THREE,B_PINK_NONE pink', '  class B_BLUE_THREE blue',
    ].join('\n');
}

export async function openDiagram(pinkLine: string) {
    await executeExpression("window.confirm = () => true");
    await executeExpression("window.pageErrorTexts = []; window.addEventListener('error', (event) => window.pageErrorTexts.push(event.message)); window.addEventListener('unhandledrejection', (event) => window.pageErrorTexts.push(String(event.reason)))");
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`, { method: 'PUT', body: buildBody(pinkLine) });
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    // The load selects the first starting block, and a selected block has a thick border.
    await executeExpression('selectEditorNode(null)');
}

export async function openClassesWindow(pinkLine: string) {
    await openDiagram(pinkLine);
    await executeExpression("document.getElementById('classesDialog').close(); document.getElementById('classesMenuBtn').click()");
}

export function toggleClassLevelsCheckbox(className: string) {
    return executeExpression(`(() => { document.querySelector('#classesList [data-class-name="${className}"] .classes-levels input').click(); return window.editorActionPromise; })()`);
}

export function readToggle(className: string) {
    return executeExpression<boolean>(`document.querySelector('#classesList [data-class-name="${className}"] .classes-levels input').checked`);
}

export function readPickerVisibility(className: string) {
    return executeExpression<string[]>(`['classes-level1', 'classes-level5'].map((picker) => getComputedStyle(document.querySelector('#classesList [data-class-name="${className}"] .' + picker)).visibility)`);
}

export function readPinkLine() {
    return executeExpression<string>("codeBox.value.split('\\n').find((line) => line.includes('classDef pink'))");
}

export async function readSavedLines() {
    await waitForExpression('pendingSaveCount === 0');
    const reply = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`);
    return (await reply.text()).split('\n');
}

export function readLook(id: string) {
    return executeExpression<{ fill: string; strokeWidth: number; textColor: string; badgeText: string | null }>(`(() => {
        const node = document.querySelector('#diagram [id*="flowchart-${id}-"]');
        const shape = node.querySelector('rect');
        const label = node.querySelector('.nodeLabel p') ?? node.querySelector('.nodeLabel');
        return {
            fill: getComputedStyle(shape).fill,
            strokeWidth: parseFloat(getComputedStyle(shape).strokeWidth),
            textColor: getComputedStyle(label).color,
            badgeText: node.querySelector('.level-badge')?.textContent ?? null,
        };
    })()`);
}

export async function selectBlock(id: string) {
    await dispatchNodeClick(id);
    await executeExpression('window.editorActionPromise');
}

export function readLevelList() {
    return executeExpression<{ disabled: boolean; value: string }>("(() => { const list = document.getElementById('nodeLevelSelect'); return { disabled: list.disabled, value: list.value }; })()");
}
