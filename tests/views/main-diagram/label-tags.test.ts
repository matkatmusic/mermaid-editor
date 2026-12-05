import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

interface LabelCase {
    name: string;
    label: string;
    text: string;
}

function getLabelCases(): LabelCase[] {
    return [
        { name: "a_tag", label: "<b>x</b>", text: "<b>x</b>" },
        { name: "a_word_in_angle_brackets", label: "open <original path> now", text: "open <original path> now" },
        { name: "an_and_sign_code", label: "&amp; &nbsp; & done", text: "&amp; &nbsp; & done" },
        { name: "compare_signs_around_a_line_break", label: "a < b<br/>c > d<BR />e", text: "a < b\nc > d\ne" },
        { name: "inline_code", label: "Use #96;a<b> && c#96; now", text: "Use a<b> && c now" },
        { name: "a_code_block", label: "#96;#96;#96;<br/>if (a < b && c > d) &amp;<br/>#96;#96;#96;", text: "if (a < b && c > d) &amp;" },
        { name: "an_icon_name", label: "a fa:fa-car and fab:fa-github", text: "a fa:fa-car and fab:fa-github" },
        { name: "two_dollar_signs", label: "pay $$x^2$$ and $$$$ now", text: "pay $$x^2$$ and $$$$ now" },
        { name: "an_icon_name_and_dollar_signs_in_a_code_block", label: "#96;#96;#96;<br/>$$ fa:fa-car $$<br/>#96;#96;#96;", text: "$$ fa:fa-car $$" },
    ];
}

async function assertMainDiagramDrawsEachCharacterOfLabel(labelCase: LabelCase) {
    await resetEditorFixture();
    await setEditorSource(`flowchart TD\n  B_ONE["${labelCase.label}"]`);
    assert.equal(await executeExpression(`readMainDrawnText(document.querySelector('#diagram g.node[id*="flowchart-B_ONE-"]'))`), labelCase.text);
}

async function assertDirectiveStartInBlockTextKeepsThatTextAndTheNextBlock() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_ONE["a %%{init b"]\n  B_TWO["next"]\n  B_ONE --> B_TWO');
    assert.deepEqual(await executeExpression(`["B_ONE", "B_TWO"].map((id) => readMainDrawnText(document.querySelector('#diagram g.node[id*="flowchart-' + id + '-"]')))`), ["a %%{init b", "next"]);
}

async function assertMainDiagramDrawsTagOfDiamondDecisionAsText() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  Q_ONE{"<i>sure</i>?"}');
    assert.equal(await executeExpression(`readMainDrawnText(document.querySelector('#diagram g.node[id*="flowchart-Q_ONE-"]'))`), "<i>sure</i>?");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    // The labels as an old file holds them: plain "<", ">" and "&". A backtick is #96;.
    for (const labelCase of getLabelCases()) {
        test(`test_the_main_diagram_draws_each_character_of_${labelCase.name}`, assertMainDiagramDrawsEachCharacterOfLabel.bind(null, labelCase));
    }
    test("test_a_directive_start_in_a_block_text_keeps_that_text_and_the_next_block", assertDirectiveStartInBlockTextKeepsThatTextAndTheNextBlock);
    test("test_the_main_diagram_draws_a_tag_of_a_diamond_decision_as_text", assertMainDiagramDrawsTagOfDiamondDecisionAsText);
}

if (import.meta.main) {
    main();
}
