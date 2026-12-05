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
        { name: "plain_text", label: "color is #fff; ok", text: "color is #fff; ok" },
        { name: "a_style_word", label: "The style:#1; end;", text: "The style:#1; end;" },
        { name: "a_class_definition_word", label: "classDef x:#1;", text: "classDef x:#1;" },
        { name: "inline_code", label: "Use #96;#fff;#96; now", text: "Use #fff; now" },
        { name: "a_code_block", label: "#96;#96;#96;<br/>a = #fff;<br/>#96;#96;#96;", text: "a = #fff;" },
        // #35; is the label code of "#", so the field and the drawing show "#".
        { name: "a_code_name", label: "#amp; and #35;", text: "#amp; and #" },
        { name: "a_quote", label: "say #quot;hi#quot;", text: 'say "hi"' },
    ];
}

async function assertMainDiagramDrawsNumberSignAsNodeTextShowsIt(labelCase: LabelCase) {
    await resetEditorFixture();
    await setEditorSource(`flowchart TD\n  B_ONE["${labelCase.label}"]`);
    assert.equal(await executeExpression(`readMainDrawnText(document.querySelector('#diagram g.node[id*="flowchart-B_ONE-"]'))`), labelCase.text);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    // An old file holds a plain "#" in a label. A backtick is #96; and a quote is #quot;.
    for (const labelCase of getLabelCases()) {
        test(`test_the_main_diagram_draws_each_number_sign_as_the_node_text_shows_it_in_${labelCase.name}`, assertMainDiagramDrawsNumberSignAsNodeTextShowsIt.bind(null, labelCase));
    }
}

if (import.meta.main) {
    main();
}
