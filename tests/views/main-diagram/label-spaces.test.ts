import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { clickNodeWithMouse } from "../../real-input.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

// Spaces at the start and the end of a line, and several spaces in a row.
const SPACED_LABEL = "  lead<br/>a          b<br/>end          <br/>x  ";
const SPACED_TEXT = "  lead\na          b\nend          \nx  ";
const SIZE_LINE = '%% ==props==: {"blockId":"B_ONE","width":360,"height":160}';
const BLOCKS = [
    { name: "an_unsized_block", id: "B_ONE", lines: [`  B_ONE["${SPACED_LABEL}"]`] },
    { name: "a_sized_block", id: "B_ONE", lines: [`  B_ONE["${SPACED_LABEL}"]`, SIZE_LINE] },
    { name: "a_block_with_a_level", id: "B_ONE", lines: ['  %% ==props==: {"blockId":"B_ONE","level":3}', `  B_ONE["${SPACED_LABEL}"]`] },
    { name: "a_hexagon_decision", id: "Q_ONE", lines: [`  Q_ONE{{"${SPACED_LABEL}"}}`] },
    { name: "a_diamond_decision", id: "Q_ONE", lines: [`  Q_ONE{"${SPACED_LABEL}"}`] },
];

async function loadLines(lines: string[]) {
    await resetEditorFixture();
    await setEditorSource(["flowchart TD", ...lines].join("\n"));
}
async function readBlockWidth(id: string) {
    return await executeExpression<number>(`document.querySelector('#diagram g.node[id*="flowchart-${id}-"]').getBBox().width`);
}

for (const block of BLOCKS) {
    test(`test_the_main_diagram_keeps_each_space_of_${block.name}`, async () => {
        await loadLines(block.lines);
        assert.equal(await executeExpression(`readMainDrawnText(document.querySelector('#diagram g.node[id*="flowchart-${block.id}-"]'))`), SPACED_TEXT);
    });
    test(`test_the_phone_view_keeps_each_space_of_${block.name}`, async () => {
        await loadLines(block.lines);
        await clickNodeWithMouse(block.id);
        assert.equal(await executeExpression(`readPhoneDrawnText(document.querySelector('#phoneDiagram [data-node-id="${block.id}"]'))`), SPACED_TEXT);
    });
    test(`test_the_spaced_text_of_${block.name}_stays_inside_its_block`, async () => {
        await loadLines(block.lines);
        // Every drawn piece of text, spaces too, lies inside the label box that Mermaid measured and inside the shape.
        const outside = await executeExpression<string[]>(`(() => {
            const node = document.querySelector('#diagram g.node[id*="flowchart-${block.id}-"]');
            const shapeBox = node.querySelector('rect, polygon, path').getBoundingClientRect();
            const labelBox = node.querySelector('foreignObject').getBoundingClientRect();
            const walker = document.createTreeWalker(node.querySelector('.nodeLabel'), NodeFilter.SHOW_TEXT);
            const outside = [];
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
            }
            return outside;
        })()`);
        assert.deepEqual(outside, []);
    });
}
test("test_spaces_in_a_row_make_a_block_wider", async () => {
    // Mermaid measures the label with the spaces, so the block grows with them.
    await loadLines(['  B_ONE["a b"]', '  B_TWO["a                              b"]']);
    assert.ok(await readBlockWidth("B_TWO") > await readBlockWidth("B_ONE") + 50);
});
