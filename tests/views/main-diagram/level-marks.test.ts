import { test } from "node:test";
import assert from "node:assert/strict";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression } from "../../cdp.ts";
import { EDITOR_FIXTURE_NAME } from "../../fixtures.ts";
import { dispatchNodeClick } from "../../editor-helpers.ts";
import { FilteredRouteViewChoice, chooseFilteredRouteView } from "../../filtered-route-view-helpers.ts";
import { computeContrastRatio } from "../../../source/model/node-level.ts";
import type { Rgb } from "../../../source/model/node-level.ts";

registerBrowserHooks(import.meta.url);

const LEVELS = [1, 2, 3, 4, 5];
const SHAPE_TARGETS = ['B_NONE', ...LEVELS.map((level) => `B_L${level}`)];
// B_TOP --> each block, so every block has an arrow into its top.
const BODY = [
    'flowchart TD',
    '  B_TOP["Top"]',
    '  Q_PICK{"Pick"}',
    '  B_NONE["Text"]',
    ...LEVELS.flatMap((level) => [`  %% ==props==: {"blockId":"B_L${level}","level":${level}}`, `  B_L${level}["Text"]`]),
    '  %% ==props==: {"blockId":"Q_DIAMOND","level":1}',
    '  Q_DIAMOND{"Ask?"}',
    '  %% ==props==: {"blockId":"B_HATCH","level":1}',
    '  B_HATCH["Text"]',
    '  B_TOP --> Q_PICK',
    ...[...SHAPE_TARGETS, 'Q_DIAMOND', 'B_HATCH'].map((id) => `  Q_PICK --> ${id}`),
    '  classDef pink fill:#f8c8c8,stroke:#c62828',
    `  class ${SHAPE_TARGETS.join(',')},Q_DIAMOND pink`,
].join('\n');

async function openLevels() {
    await executeExpression("window.confirm = () => true");
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: 'PUT', body: BODY });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
}

interface BlockLook {
    fill: string;
    strokeWidth: number;
    textColor: string;
    badgeText: string | null;
}

function readLook(id: string) {
    return executeExpression<BlockLook>(`(() => {
        const node = document.querySelector('#diagram [id*="flowchart-${id}-"]');
        const shape = node.querySelector('rect, path, polygon');
        const label = node.querySelector('.nodeLabel p') ?? node.querySelector('.nodeLabel');
        return {
            fill: getComputedStyle(shape).fill,
            strokeWidth: parseFloat(getComputedStyle(shape).strokeWidth),
            textColor: getComputedStyle(label).color,
            badgeText: node.querySelector('.level-badge')?.textContent ?? null,
        };
    })()`);
}

function parseRgb(color: string) {
    return color.match(/\d+/g)!.slice(0, 3).map(Number) as Rgb;
}

function measureBrightness(color: string) {
    return computeContrastRatio(parseRgb(color), [0, 0, 0]);
}

function readBadgePlace(id: string) {
    return executeExpression<{ centerOffset: number; badgeTop: number; blockTop: number; arrowEndY: number; badgeBottom: number; blockBottom: number }>(`(() => {
        const node = document.querySelector('#diagram [id*="flowchart-${id}-"]');
        const block = node.querySelector('rect, path, polygon').getBoundingClientRect();
        const badge = node.querySelector('.level-badge').getBoundingClientRect();
        const arrow = [...document.querySelectorAll('#diagram path.flowchart-link')].find((path) => path.id.includes('_${id}_'));
        const end = arrow.getPointAtLength(arrow.getTotalLength()).matrixTransform(arrow.getScreenCTM());
        return { centerOffset: (badge.left + badge.right) / 2 - (block.left + block.right) / 2, badgeTop: badge.top, blockTop: block.top, arrowEndY: end.y, badgeBottom: badge.bottom, blockBottom: block.bottom };
    })()`);
}

test('test_level_badge_shows_an_arrow_and_the_level_number', async () => {
    await openLevels();
    assert.equal((await readLook('B_L5')).badgeText, '⇧5');
});

test('test_level_badge_is_at_the_top_center_inside_the_block', async () => {
    await openLevels();
    for (const id of ['B_L1', 'B_L5', 'Q_DIAMOND']) {
        const place = await readBadgePlace(id);
        assert.ok(Math.abs(place.centerOffset) <= 1.5, `${id} ${JSON.stringify(place)}`);
        assert.ok(place.badgeTop >= place.blockTop, `${id} ${JSON.stringify(place)}`);
        assert.ok(place.badgeBottom < (place.blockTop + place.blockBottom) / 2 + 2, `${id} ${JSON.stringify(place)}`);
    }
});

test('test_level_badge_does_not_overlap_the_arrow_into_the_block', async () => {
    await openLevels();
    for (const id of ['B_L1', 'B_L5', 'Q_DIAMOND']) {
        const place = await readBadgePlace(id);
        // The arrow comes from above and its head ends at the arrow end, so a badge below that point is clear of it.
        assert.ok(place.badgeTop >= place.arrowEndY, `${id} ${JSON.stringify(place)}`);
    }
});

test('test_each_larger_level_has_a_brighter_fill', async () => {
    await openLevels();
    const brightness: number[] = [];
    for (const level of LEVELS)
        brightness.push(measureBrightness((await readLook(`B_L${level}`)).fill));
    for (let place = 1; place < brightness.length; place++)
        assert.ok(brightness[place] > brightness[place - 1], brightness.join(' '));
    assert.equal((await readLook('B_L5')).fill, (await readLook('B_NONE')).fill);
});

test('test_each_larger_level_has_a_thicker_border_than_no_level', async () => {
    await openLevels();
    const widths: number[] = [];
    for (const id of SHAPE_TARGETS)
        widths.push((await readLook(id)).strokeWidth);
    for (let place = 1; place < widths.length; place++)
        assert.ok(widths[place] > widths[place - 1], widths.join(' '));
});

test('test_a_block_with_no_level_looks_as_before', async () => {
    await openLevels();
    assert.deepEqual(await readLook('B_NONE'), { fill: 'rgb(248, 200, 200)', strokeWidth: 1, textColor: 'rgb(0, 0, 0)', badgeText: null });
});

test('test_block_text_is_readable_on_every_level', async () => {
    await openLevels();
    for (const id of [...SHAPE_TARGETS, 'Q_DIAMOND']) {
        const look = await readLook(id);
        const contrast = computeContrastRatio(parseRgb(look.textColor), parseRgb(look.fill));
        assert.ok(contrast >= 4.5, `${id} contrast ${contrast}`);
    }
});

test('test_a_diamond_gets_the_level_shade_and_border', async () => {
    await openLevels();
    const diamond = await readLook('Q_DIAMOND');
    const block = await readLook('B_L1');
    assert.equal(diamond.fill, block.fill);
    assert.equal(diamond.strokeWidth, block.strokeWidth);
});

test('test_a_hatched_block_keeps_its_hatch_in_the_level_shade', async () => {
    await openLevels();
    assert.match((await readLook('B_HATCH')).fill, /url\(.*unclassed-stripe-pattern-level-1.*\)/);
});

test('test_a_filtered_route_view_shows_the_level_marks', async () => {
    await openLevels();
    await chooseFilteredRouteView(FilteredRouteViewChoice.OnePath);
    // The first path ends at the block with no level; the next path ends at the level 1 block.
    await executeAndWaitForRender(() => executeExpression("document.getElementById('nextViewPathBtn').click()"));
    assert.equal((await readLook('B_L1')).badgeText, '⇧1');
    assert.equal((await readLook('B_L1')).strokeWidth, 2);
    await chooseFilteredRouteView(FilteredRouteViewChoice.All);
});

test('test_the_minimap_draws_one_box_for_each_block_with_a_level', async () => {
    await openLevels();
    await executeExpression("document.getElementById('minimapBtn').click()");
    assert.equal(
        await executeExpression("document.querySelectorAll('#minimapShapes rect').length"),
        await executeExpression("document.querySelectorAll('#diagram g.node').length"),
    );
    await executeExpression("document.getElementById('minimapBtn').click()");
});

test('test_a_selected_block_with_a_level_keeps_the_selected_border', async () => {
    await openLevels();
    await dispatchNodeClick('B_L5');
    await executeExpression('window.editorActionPromise');
    assert.equal((await readLook('B_L5')).strokeWidth, 4);
});
