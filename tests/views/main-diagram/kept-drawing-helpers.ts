import { SERVER_PORT } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression } from "../../cdp.ts";
import { dispatchNodeClick } from "../../editor-helpers.ts";
import { getEditorFixtureName } from "../../fixtures.ts";

export function buildDiagram(levelColor: string) {
    return [
        'flowchart TD',
        '  %% ==props==: {"blockId":"B_ONE","level":3,"note":"a note"}',
        '  B_ONE["One"]',
        '  B_TWO["Two"]',
        '  B_ONE --> B_TWO',
        `  classDef Pink fill:#ffc0cb,stroke:#000000,level1:${levelColor},level5:${levelColor}`,
        '  class B_ONE Pink',
    ].join('\n');
}

export function writeFixtureOnDisk(source: string) {
    return fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`, { method: "PUT", body: source });
}

function loadFixtureDiagram() {
    return executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
}

// A loaded file has a save target, so each click rewrites the view lines.
export async function openDiagramAndCountDraws() {
    await writeFixtureOnDisk(buildDiagram("#00ff00"));
    await executeAndWaitForRender(loadFixtureDiagram);
    await executeExpression(`(() => {
        window.__originalMermaidRender ??= mermaid.render;
        window.__drawCount = 0;
        mermaid.render = (...args) => {
            window.__drawCount++;
            return window.__originalMermaidRender.apply(mermaid, args);
        };
    })()`);
}

export function readDrawCount() {
    return executeExpression<number>("window.__drawCount");
}

export function readLabel(id: string) {
    return executeExpression<string>(`document.querySelector('#diagram [id*="flowchart-${id}-"] .nodeLabel').textContent.trim()`);
}

export function readFill(id: string) {
    return executeExpression<string>(`getComputedStyle(document.querySelector('#diagram [id*="flowchart-${id}-"]').querySelector('rect, path, polygon')).fill`);
}

export function dispatchClickOnNodeAndWaitForRender(id: string) {
    function dispatchClickOnNode() {
        return dispatchNodeClick(id);
    }
    return executeAndWaitForRender(dispatchClickOnNode);
}
