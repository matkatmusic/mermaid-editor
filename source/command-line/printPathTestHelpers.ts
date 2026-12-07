import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseEditorGraph } from '../model/editorGraphParse.ts';

// Path 0x00 takes Yes; path 0x01 takes No.
function getSourceNodeLines() {
    return [
        'flowchart LR',
        '  %% ==props==: {"blockId":"B_START","note":"kept note"}',
        '  B_START["Start"]',
        '  Q_ASK{{"Ask?"}}',
        '  Q_CHOICE_ASK_YES["Yes"]',
        '  Q_CHOICE_ASK_NO["No"]',
        '  B_YES["Yes block"]',
        '  B_NO["No block"]',
        '  B_END["End"]',
    ];
}

function getSourceArrowLines() {
    return [
        '  B_START --> Q_ASK',
        '  Q_ASK --> Q_CHOICE_ASK_YES',
        '  Q_ASK --> Q_CHOICE_ASK_NO',
        '  Q_CHOICE_ASK_YES --> B_YES',
        '  Q_CHOICE_ASK_NO --> B_NO',
        '  B_YES --> B_END',
        '  B_NO --> B_END',
    ];
}

export function getSource() {
    return [...getSourceNodeLines(), ...getSourceArrowLines()].join('\n');
}

export function getAllIds() {
    return ['B_END', 'B_NO', 'B_START', 'B_YES', 'Q_ASK', 'Q_CHOICE_ASK_NO', 'Q_CHOICE_ASK_YES'];
}

export function executePrintPathCli(options: string[], source: string = getSource()) {
    // The folder name has a space, as a real diagram path can.
    const cli = join(import.meta.dirname, 'printPath.ts');
    const file = join(mkdtempSync(join(tmpdir(), 'print path ')), 'test.mmd');
    writeFileSync(file, source);
    return spawnSync('bun', [cli, file, ...options], { encoding: 'utf8' });
}

export function listPrintedIds(options: string[]) {
    const result = executePrintPathCli(options);
    assert.equal(result.status, 0, result.stderr);
    const { graph, problems } = parseEditorGraph(result.stdout);
    assert.deepEqual(problems, []);
    return [...graph.nodes.keys()].sort();
}

export function assertFails(options: string[], message: RegExp, source: string = getSource()) {
    const result = executePrintPathCli(options, source);
    assert.notEqual(result.status, 0);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, message);
}

// One route: B_ENTRY, B_TOP (5), B_MID (3), B_LOW (1), B_PLAIN, B_TARGET (4), B_AFTER, and back to B_TOP.
function createLevelChainLines() {
    const levelChain = ['B_ENTRY', 'B_TOP', 'B_MID', 'B_LOW', 'B_PLAIN', 'B_TARGET', 'B_AFTER'];
    const nodeLines: string[] = [];
    for (const id of levelChain) {
        nodeLines.push(`  ${id}["${id}"]`);
    }
    const edgeLines: string[] = [];
    for (let place = 1; place < levelChain.length; place++) {
        edgeLines.push(`  ${levelChain[place - 1]} --> ${levelChain[place]}`);
    }
    return [...nodeLines, ...edgeLines];
}

export function getLevelSource() {
    return [
        'flowchart TD',
        '  %% ==props==: {"blockId":"B_TOP","level":5}',
        '  %% ==props==: {"blockId":"B_MID","level":3}',
        '  %% ==props==: {"blockId":"B_LOW","level":1}',
        '  %% ==props==: {"blockId":"B_TARGET","level":4}',
        ...createLevelChainLines(),
        '  B_AFTER --> B_TOP',
    ].join('\n');
}

export function listPrintedLevelIds(options: string[]) {
    const result = executePrintPathCli(['--path', '0x0', ...options], getLevelSource());
    assert.equal(result.status, 0, result.stderr);
    const { graph, problems } = parseEditorGraph(result.stdout);
    assert.deepEqual(problems, []);
    return [...graph.nodes.keys()].sort();
}
