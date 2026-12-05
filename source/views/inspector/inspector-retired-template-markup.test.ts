import { test } from "node:test";
import assert from "node:assert/strict";
import { InspectorRetiredTemplateMarkup } from "./inspector-retired-template-markup.ts";

function assertInspectorRetiredTemplateMarkupHoldsOldInspectorInsideTemplate() {
    // Scenario: the retired inspector sits inside a template element.  Step: check the template tags and the old text box.
    const inspectorRetiredTemplateMarkup = InspectorRetiredTemplateMarkup.getInstance().markup;
    assert.ok(inspectorRetiredTemplateMarkup.includes("<template>"));
    assert.ok(inspectorRetiredTemplateMarkup.endsWith("</template>"));
    assert.ok(inspectorRetiredTemplateMarkup.includes('<input id="nodeTextInput" type="text">'));
}

test("test_inspectorRetiredTemplateMarkup_holds_the_old_inspector_inside_a_template", assertInspectorRetiredTemplateMarkupHoldsOldInspectorInsideTemplate);
