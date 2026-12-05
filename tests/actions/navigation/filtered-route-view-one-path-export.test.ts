import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { executeExpression } from '../../cdp.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { loadFilteredRouteViewSource } from '../../filtered-route-view-helpers.ts';
import { findNeighbourDigits } from '../../../source/model/path-neighbour-digits.ts';
import { computeDigitPath } from '../../../source/model/path-diagram.ts';
import type { PathDiagram } from '../../../source/model/path-diagram.ts';
import type { Edge } from '../../../source/model/editor-types.ts';
import { LOOP_SOURCE } from './filtered-route-view-one-path-helpers.ts';

function joinPathIds(pathIds: string[]): string {
    return pathIds.join(' ');
}

async function assertEveryDigitPathIsAnExportAllPath() {
    await loadFilteredRouteViewSource(LOOP_SOURCE);
    const edges: Edge[] = [['S', 'Q'], ['Q', 'A'], ['A', 'Q'], ['Q', 'B'], ['B', 'Q'], ['Q', 'E'], ['T', 'Q']];
    const exported: string[][] = await executeExpression<string>(`JSON.stringify(listAllPathIds(${JSON.stringify(edges)}))`).then(JSON.parse);
    const exportedPaths: string[] = [];
    for (const exportedPathIds of exported)
        exportedPaths.push(joinPathIds(exportedPathIds));
    const diagram: PathDiagram = { startIds: ['S', 'T'], decisionIds: ['Q'], edges };
    let digits: number[] | null = [0, 0];
    while (digits) {
        const path = joinPathIds(computeDigitPath(diagram, digits).pathIds);
        assert.ok(exportedPaths.includes(path), path);
        digits = findNeighbourDigits(diagram, digits, 1);
    }
}

function registerOnePathExportTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_every_digit_path_is_an_export_all_path', assertEveryDigitPathIsAnExportAllPath);
}

describe('one path export', registerOnePathExportTests);
