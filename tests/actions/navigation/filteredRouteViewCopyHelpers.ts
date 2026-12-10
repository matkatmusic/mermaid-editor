import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { executeExpression } from '../../cdp.ts';
import { resetEditorFixture } from '../../editorHelpers.ts';
import { dispatchMouseClickOnNode } from '../../realInput.ts';
import { getFilteredRouteViewSource } from '../../filteredRouteViewHelpers.ts';
import { parseEditorGraph } from '../../../source/model/editorGraphParse.ts';

// After B_A the walk must take choice B, so no path number draws the route that then takes Exit.
function getLoopBlockLines(): string[] {
    return [
        'flowchart TD',
        '  B_START["Start"]',
        '  Q_LOOP{{"Loop?"}}',
        '  Q_CHOICE_LOOP_A["A"]',
        '  Q_CHOICE_LOOP_B["B"]',
        '  Q_CHOICE_LOOP_EXIT["Exit"]',
        '  B_A["A block"]',
        '  B_B["B block"]',
        '  B_END["End"]',
    ];
}

function getLoopArrowLines(): string[] {
    return [
        '  B_START --> Q_LOOP',
        '  Q_LOOP --> Q_CHOICE_LOOP_A',
        '  Q_LOOP --> Q_CHOICE_LOOP_B',
        '  Q_LOOP --> Q_CHOICE_LOOP_EXIT',
        '  Q_CHOICE_LOOP_A --> B_A',
        '  Q_CHOICE_LOOP_B --> B_B',
        '  Q_CHOICE_LOOP_EXIT --> B_END',
        '  B_A --> Q_LOOP',
        '  B_B --> Q_LOOP',
    ];
}

export function getLoopSource(): string {
    return [...getLoopBlockLines(), ...getLoopArrowLines()].join('\n');
}

// The tool runs on a real file, so each test opens one; its folder name has a space.
export async function openDiagramFile(source: string = getFilteredRouteViewSource()) {
    const file = join(mkdtempSync(join(tmpdir(), 'copy command ')), 'diagram.mmd');
    writeFileSync(file, source);
    await resetEditorFixture();
    await executeExpression(`renderOpenedFile(${JSON.stringify(file)}, ${JSON.stringify(source)})`);
    // The test reads what the page writes to the clipboard.
    await executeExpression('window.copied = []; navigator.clipboard.writeText = async (text) => { window.copied.push(text); };');
    return file;
}

export async function dispatchFilterClick(id: string) {
    await dispatchMouseClickOnNode(id);
}

export function readCopiedTexts(): Promise<string[]> {
    return executeExpression<string>('JSON.stringify(window.copied)').then(JSON.parse);
}

export function isDisabled(id: string): Promise<boolean> {
    return executeExpression(`document.getElementById('${id}').disabled`);
}

export function countShownBoxes(id: string): Promise<number> {
    return executeExpression(`document.getElementById('${id}').getClientRects().length`);
}

// Runs the copied command in the project folder and lists the block ids it prints.
export function listPrintedIds(command: string) {
    const projectFolder = join(import.meta.dirname, '..', '..', '..', '..');
    const result = spawnSync('sh', ['-c', command], { cwd: projectFolder, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    return [...parseEditorGraph(result.stdout).graph.nodes.keys()].sort();
}
