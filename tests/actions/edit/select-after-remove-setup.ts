import { executeExpression, waitForEditorAction } from '../../cdp.ts';
import { resetEditorFixture, setEditorSource } from '../../editor-helpers.ts';

// A diagram that is much taller than the main view.
export function getTallChainSource(): string {
    let source = 'flowchart TD\n';
    for (let index = 1; index <= 14; index++) {
        source += `  B_${index}["Block ${index}"]\n`;
    }
    for (let index = 1; index <= 13; index++) {
        source += `  B_${index} --> B_${index + 1}`;
        if (index < 13) {
            source += '\n';
        }
    }
    return source;
}

export async function resetEditorToSource(source: string) {
    await resetEditorFixture();
    await setEditorSource(source);
}

export async function executeButtonClick(id: string) {
    await executeExpression(`document.getElementById('${id}').click()`);
    await waitForEditorAction();
}

export function setMainViewScrollTop(top: number) {
    return executeExpression(`document.getElementById('output').scrollTop = ${top}`);
}

export function readSelectedId() {
    return executeExpression('state.selectedEditorNodeId');
}

export function measureVerticalOffsetFromPaneCenter(id: string): Promise<number> {
    return executeExpression(`(() => {
        const pane = document.getElementById('output').getBoundingClientRect();
        const node = document.querySelector('#diagram [id*="flowchart-${id}-"]').getBoundingClientRect();
        return Math.abs(node.top + node.height / 2 - (pane.top + pane.height / 2));
    })()`);
}
