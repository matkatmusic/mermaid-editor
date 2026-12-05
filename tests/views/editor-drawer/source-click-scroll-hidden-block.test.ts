import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchMouseClickAtPoint, findTextPoint, loadOnePathView, readShownPopupText } from "./source-click-scroll-helpers.ts";

async function assertClickOnTheNameOfAHiddenBlockShowsTheNotInDiagramPopup() {
    await loadOnePathView();
    await dispatchMouseClickAtPoint(await findTextPoint(7, "B_NO"));
    assert.equal(await readShownPopupText(), "not in diagram: hidden by view type");
}

async function assertClickOnBlockTextInAFilteredRouteViewShowsNoPopup() {
    // Step: "block" is part of a block text, not a block name.
    await loadOnePathView();
    await executeExpression("document.getElementById('notInDiagramPopup').hidden = true");
    await dispatchMouseClickAtPoint(await findTextPoint(7, "block"));
    assert.equal(await readShownPopupText(), "");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_click_on_the_name_of_a_hidden_block_shows_the_not_in_diagram_popup", assertClickOnTheNameOfAHiddenBlockShowsTheNotInDiagramPopup);
    test("test_click_on_block_text_in_a_filtered_route_view_shows_no_popup", assertClickOnBlockTextInAFilteredRouteViewShowsNoPopup);
}

if (import.meta.main) {
    main();
}
