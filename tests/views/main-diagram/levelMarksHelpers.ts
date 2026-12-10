import { SERVER_PORT } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { computeContrastRatio } from "../../../source/model/nodeLevel.ts";
import type { Rgb } from "../../../source/model/nodeLevel.ts";

export function getLevels() {
    return [1, 2, 3, 4, 5];
}

export function getShapeTargets() {
    const shapeTargets = ['B_NONE'];
    for (const level of getLevels())
        shapeTargets.push(`B_L${level}`);
    return shapeTargets;
}

function buildLevelBlockLines() {
    const lines: string[] = [];
    for (const level of getLevels())
        lines.push(`  %% ==props==: {"blockId":"B_L${level}","level":${level}}`, `  B_L${level}["Text"]`);
    return lines;
}

function buildPickArrowLines() {
    const lines: string[] = [];
    for (const [index, id] of [...getShapeTargets(), 'Q_DIAMOND', 'B_HATCH'].entries()) {
        const choiceId = `Q_CHOICE_PICK_${index + 1}`;
        lines.push(`  ${choiceId}["Go"]`, `  Q_PICK --> ${choiceId} --> ${id}`);
    }
    return lines;
}

function buildSpecialBlockLines() {
    return [
        '  %% ==props==: {"blockId":"Q_DIAMOND","level":1}',
        '  Q_DIAMOND{"Ask?"}',
        '  %% ==props==: {"blockId":"B_HATCH","level":1}',
        '  B_HATCH["Text"]',
    ];
}

export function buildLevelsDiagramText() {
    // B_TOP --> each block, so every block has an arrow into its top.
    const lines = [
        'flowchart TD',
        '  B_TOP["Top"]',
        '  Q_PICK{"Pick"}',
        '  B_NONE["Text"]',
        ...buildLevelBlockLines(),
        ...buildSpecialBlockLines(),
        '  B_TOP --> Q_PICK',
        ...buildPickArrowLines(),
        '  classDef pink fill:#f8c8c8,stroke:#c62828',
        `  class ${getShapeTargets().join(',')},Q_DIAMOND pink`,
    ];
    return lines.join('\n');
}

export async function openLevels() {
    await executeExpression("window.confirm = () => true");
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`, { method: 'PUT', body: buildLevelsDiagramText() });
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
}

interface BlockLook {
    fill: string;
    strokeWidth: number;
    textColor: string;
    badgeText: string | null;
}

export function readLook(id: string) {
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

export function parseRgb(color: string) {
    const digitGroups = color.match(/\d+/g)!;
    const rgb: number[] = [];
    for (const digits of digitGroups.slice(0, 3))
        rgb.push(Number(digits));
    return rgb as Rgb;
}

export function measureBrightness(color: string) {
    return computeContrastRatio(parseRgb(color), [0, 0, 0]);
}

export function readBadgePlace(id: string) {
    return executeExpression<{ centerOffset: number; badgeTop: number; blockTop: number; arrowEndY: number; badgeBottom: number; blockBottom: number }>(`(() => {
        const node = document.querySelector('#diagram [id*="flowchart-${id}-"]');
        const block = node.querySelector('rect, path, polygon').getBoundingClientRect();
        const badge = node.querySelector('.level-badge').getBoundingClientRect();
        const arrow = [...document.querySelectorAll('#diagram path.flowchart-link')].find((path) => path.id.includes('_${id}_'));
        const end = arrow.getPointAtLength(arrow.getTotalLength()).matrixTransform(arrow.getScreenCTM());
        return { centerOffset: (badge.left + badge.right) / 2 - (block.left + block.right) / 2, badgeTop: badge.top, blockTop: block.top, arrowEndY: end.y, badgeBottom: badge.bottom, blockBottom: block.bottom };
    })()`);
}
