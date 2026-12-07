import { SERVER_PORT } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { getEditorFixtureName } from "../../fixtures.ts";

// eslint-disable-next-line no-restricted-syntax -- classLevelColors.test.ts and classLevelColorsBlockFill.test.ts import this value by name and are outside this job
export const PLAIN_CLASS_LINE ='  classDef forwards fill:#c8f7c5,stroke:#6da26f';
// eslint-disable-next-line no-restricted-syntax -- classLevelColorsBlockFill.test.ts imports this value by name and is outside this job
export const PICKED_CLASS_LINE ='  classDef forwards fill:#c8f7c5,stroke:#6da26f,level1:#000000,level5:#ffffff';

function buildBody(classLine: string) {
    return [
        'flowchart TD',
        '  B_NONE["none"]',
        '  %% ==props==: {"blockId":"B_ONE","level":1}\n  B_ONE["one"]',
        '  %% ==props==: {"blockId":"B_THREE","level":3}\n  B_THREE["three"]',
        '  %% ==props==: {"blockId":"B_FIVE","level":5}\n  B_FIVE["five"]',
        '  B_NONE --> B_ONE\n  B_ONE --> B_THREE\n  B_THREE --> B_FIVE',
        classLine,
        '  class B_NONE,B_ONE,B_THREE,B_FIVE forwards',
    ].join('\n');
}

export async function openClassesWindow(classLine: string) {
    await executeExpression("window.confirm = () => true");
    await executeExpression("window.pageErrorTexts = []; window.addEventListener('error', (event) => window.pageErrorTexts.push(event.message)); window.addEventListener('unhandledrejection', (event) => window.pageErrorTexts.push(String(event.reason)))");
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`, { method: 'PUT', body: buildBody(classLine) });
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    // The load selects the first starting block, and a selected block has the selection border.
    await executeExpression('selectEditorNode(null)');
    await executeExpression("document.getElementById('classesDialog').close(); document.getElementById('classesMenuBtn').click()");
}

export function setPickerColor(inputClass: string, color: string) {
    return executeExpression(`(() => { const input = document.querySelector('#classesList .${inputClass}'); input.value = '${color}'; input.dispatchEvent(new Event('change', { bubbles: true })); return window.editorActionPromise; })()`);
}

export function readPicker(inputClass: string) {
    return executeExpression<string>(`document.querySelector('#classesList .${inputClass}').value`);
}

export function readClassLine() {
    return executeExpression<string>("codeBox.value.split('\\n').find((line) => line.includes('classDef forwards'))");
}

export function readShape(id: string) {
    return executeExpression<{ fill: string; stroke: string; style: string }>(`(() => {
        const shape = document.querySelector('#diagram [id*="flowchart-${id}-"] rect');
        return { fill: getComputedStyle(shape).fill, stroke: getComputedStyle(shape).stroke, style: shape.getAttribute('style') };
    })()`);
}
