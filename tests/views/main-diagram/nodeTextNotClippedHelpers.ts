import { executeExpression } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

function getToleranceInPixels(): number {
    return 1.5;
}
export async function loadSource(source: string) {
    await resetEditorFixture();
    await setEditorSource(source);
    // The overlay scrollbar of #output covers text at the pane edge, so elementFromPoint there returns #output.
    await executeExpression("document.getElementById('output').style.scrollbarWidth = 'none'");
    // await waitMilliseconds(1500);
}
export interface TextLineReport { nodeId: string; text: string; problems: string[] }
export interface TextLineMeasurement { nodeCount: number; lineCount: number; reports: TextLineReport[] }
function buildPageBoundsProblemsScript(): string {
    return `function listBoundsProblems(rect, shapeBox) {
        const tolerance = ${getToleranceInPixels()};
        const problems = [];
        if (rect.left < shapeBox.left - tolerance) problems.push('left of shape by ' + (shapeBox.left - rect.left));
        if (rect.right > shapeBox.right + tolerance) problems.push('right of shape by ' + (rect.right - shapeBox.right));
        if (rect.top < shapeBox.top - tolerance) problems.push('above shape by ' + (shapeBox.top - rect.top));
        if (rect.bottom > shapeBox.bottom + tolerance) problems.push('below shape by ' + (rect.bottom - shapeBox.bottom));
        return problems;
    }`;
}
function buildPageMissingHitDescriptionScript(): string {
    return `function describeMissingHit(name, hit, x, y) {
        const hitName = hit ? hit.tagName + '#' + hit.id + '.' + (hit.getAttribute('class') ?? '') : 'nothing';
        return 'the ' + name + ' of the line is not drawn (hit ' + hitName + ' at ' + Math.round(x) + ',' + Math.round(y) + ')';
    }`;
}
function buildPageHitProblemsScript(): string {
    return `function listHitProblems(rect, label, outputBox) {
        const problems = [];
        const middleY = (rect.top + rect.bottom) / 2;
        const middleX = (rect.left + rect.right) / 2;
        const samples = { left: [rect.left + 1, middleY], right: [rect.right - 1, middleY], top: [middleX, rect.top + 3], bottom: [middleX, rect.bottom - 3] };
        for (const [name, [x, y]] of Object.entries(samples)) {
            // A block wider than the diagram pane runs under a panel: that part is not on screen.
            if (!(x > outputBox.left && x < outputBox.right && y > outputBox.top && y < outputBox.bottom)) continue;
            const hit = document.elementFromPoint(x, y);
            if (!hit || !label.contains(hit)) problems.push(describeMissingHit(name, hit, x, y));
        }
        return problems;
    }`;
}
function buildPageMeasureTextNodeScript(): string {
    return `function measureTextNode(current, label, shapeBox, outputBox, nodeId, result) {
        const range = document.createRange();
        range.selectNodeContents(current);
        for (const rect of range.getClientRects()) {
            if (rect.width === 0) continue;
            result.lineCount++;
            const problems = [...listBoundsProblems(rect, shapeBox), ...listHitProblems(rect, label, outputBox)];
            if (problems.length > 0) result.reports.push({ nodeId, text: current.data.trim().slice(0, 40), problems });
        }
    }`;
}
function buildPageMeasureNodeScript(): string {
    return `function measureNode(node, outputBox) {
        const result = { lineCount: 0, reports: [] };
        const label = node.querySelector('.nodeLabel');
        if (!label) return result;
        const shape = node.querySelector('rect.label-container, polygon.label-container, rect, polygon');
        node.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
        const shapeBox = shape.getBoundingClientRect();
        const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
        for (let current = walker.nextNode(); current; current = walker.nextNode()) {
            if (current.data.trim()) measureTextNode(current, label, shapeBox, outputBox, node.id, result);
        }
        return result;
    }`;
}
function buildPageMeasureScript(): string {
    const functionDefinitions = [buildPageBoundsProblemsScript(), buildPageMissingHitDescriptionScript(), buildPageHitProblemsScript(), buildPageMeasureTextNodeScript(), buildPageMeasureNodeScript()].join("\n");
    return `JSON.stringify((() => {
        ${functionDefinitions}
        const outputBox = document.getElementById('output').getBoundingClientRect();
        const total = { nodeCount: 0, lineCount: 0, reports: [] };
        for (const node of document.querySelectorAll('#diagram g.node')) {
            total.nodeCount++;
            const measured = measureNode(node, outputBox);
            total.lineCount += measured.lineCount;
            total.reports.push(...measured.reports);
        }
        return total;
    })())`;
}
// Every text line must lie inside its shape box, and the browser must draw both ends of the line.
export async function findTextLineProblems(): Promise<TextLineMeasurement> {
    const measurementJson = await executeExpression<string>(buildPageMeasureScript());
    return JSON.parse(measurementJson) as TextLineMeasurement;
}
export function formatProblemReports(reports: TextLineReport[]): string {
    const firstReports = reports.slice(0, 12);
    const reportLines: string[] = [];
    for (const report of firstReports)
        reportLines.push(`${report.nodeId} "${report.text}": ${report.problems.join(", ")}`);
    return reportLines.join("\n");
}
