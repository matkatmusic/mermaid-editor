import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode } from "../../real-input.ts";

interface SpacedBlock {
    name: string;
    id: string;
    lines: string[];
}

// Spaces at the start and the end of a line, and several spaces in a row.
function getSpacedLabel() {
    return "  lead<br/>a          b<br/>end          <br/>x  ";
}

function getSpacedText() {
    return "  lead\na          b\nend          \nx  ";
}

function getSizeLine() {
    return '%% ==props==: {"blockId":"B_ONE","width":360,"height":160}';
}

function getSpacedBlocks(): SpacedBlock[] {
    const spacedLabel = getSpacedLabel();
    return [
        { name: "an_unsized_block", id: "B_ONE", lines: [`  B_ONE["${spacedLabel}"]`] },
        { name: "a_sized_block", id: "B_ONE", lines: [`  B_ONE["${spacedLabel}"]`, getSizeLine()] },
        { name: "a_block_with_a_level", id: "B_ONE", lines: ['  %% ==props==: {"blockId":"B_ONE","level":3}', `  B_ONE["${spacedLabel}"]`] },
        { name: "a_hexagon_decision", id: "Q_ONE", lines: [`  Q_ONE{{"${spacedLabel}"}}`] },
        { name: "a_diamond_decision", id: "Q_ONE", lines: [`  Q_ONE{"${spacedLabel}"}`] },
    ];
}

async function loadLines(lines: string[]) {
    await resetEditorFixture();
    await setEditorSource(["flowchart TD", ...lines].join("\n"));
}

async function readBlockWidth(id: string) {
    return await executeExpression<number>(`document.querySelector('#diagram g.node[id*="flowchart-${id}-"]').getBBox().width`);
}

function getShapeAndLabelBoxScript(blockId: string) {
    return `
        const node = document.querySelector('#diagram g.node[id*="flowchart-${blockId}-"]');
        const shapeBox = node.querySelector('rect, polygon, path').getBoundingClientRect();
        const labelBox = node.querySelector('foreignObject').getBoundingClientRect();
        const walker = document.createTreeWalker(node.querySelector('.nodeLabel'), NodeFilter.SHOW_TEXT);
        const outside = [];`;
}

function getCheckEachTextPieceScript() {
    return `
        for (let current = walker.nextNode(); current; current = walker.nextNode()) {
            const range = document.createRange();
            range.selectNodeContents(current);
            for (const rect of range.getClientRects()) {
                if (rect.left < shapeBox.left - 1.5) outside.push(current.data + ': left of the shape');
                if (rect.right > shapeBox.right + 1.5) outside.push(current.data + ': right of the shape');
                if (rect.bottom > shapeBox.bottom + 1.5) outside.push(current.data + ': below the shape');
                // A block with a margin puts its text a few pixels outside the label box on purpose (node-size.ts).
                if (rect.width > labelBox.width + 24.5) outside.push(current.data + ': wider than the label box');
            }
        }`;
}

async function assertMainDiagramKeepsEachSpace(block: SpacedBlock) {
    await loadLines(block.lines);
    assert.equal(await executeExpression(`readMainDrawnText(document.querySelector('#diagram g.node[id*="flowchart-${block.id}-"]'))`), getSpacedText());
}

async function assertPhoneViewKeepsEachSpace(block: SpacedBlock) {
    await loadLines(block.lines);
    await dispatchMouseClickOnNode(block.id);
    assert.equal(await executeExpression(`readPhoneDrawnText(document.querySelector('#phoneDiagram [data-node-id="${block.id}"]'))`), getSpacedText());
}

async function assertSpacedTextStaysInsideBlock(block: SpacedBlock) {
    await loadLines(block.lines);
    // Every drawn piece of text, spaces too, lies inside the label box that Mermaid measured and inside the shape.
    const script = `(() => {${getShapeAndLabelBoxScript(block.id)}${getCheckEachTextPieceScript()}
        return outside;
    })()`;
    const outside = await executeExpression<string[]>(script);
    assert.deepEqual(outside, []);
}

async function assertSpacesInARowMakeBlockWider() {
    // Mermaid measures the label with the spaces, so the block grows with them.
    await loadLines(['  B_ONE["a b"]', '  B_TWO["a                              b"]']);
    assert.ok(await readBlockWidth("B_TWO") > await readBlockWidth("B_ONE") + 50);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    for (const block of getSpacedBlocks()) {
        test(`test_the_main_diagram_keeps_each_space_of_${block.name}`, assertMainDiagramKeepsEachSpace.bind(null, block));
        test(`test_the_phone_view_keeps_each_space_of_${block.name}`, assertPhoneViewKeepsEachSpace.bind(null, block));
        test(`test_the_spaced_text_of_${block.name}_stays_inside_its_block`, assertSpacedTextStaysInsideBlock.bind(null, block));
    }
    test("test_spaces_in_a_row_make_a_block_wider", assertSpacesInARowMakeBlockWider);
}

if (import.meta.main) {
    main();
}
