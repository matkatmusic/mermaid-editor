import "../../../tests/replacePageElements.ts";
import { test } from "node:test";
import assert from "node:assert/strict";

async function loadViewEditByAction() {
    // Loaded here: a static import links the page elements before the first file replaces them.
    const { VIEW_EDIT_BY_ACTION } = await import("./nodeInspectorActions.ts");
    return VIEW_EDIT_BY_ACTION;
}

async function assertRefusableActionMapsToItsViewEdit() {
    const VIEW_EDIT_BY_ACTION = await loadViewEditByAction();
    // Scenario: a refusable inspector action maps to the view edit that a view can refuse.
    // Step: look up the remove-choices action.
    const viewEdit = VIEW_EDIT_BY_ACTION["remove-choices"];
    // Step: the view edit is removeChoices.
    assert.equal(viewEdit, "removeChoices");
}

async function assertUnlistedActionHasNoViewEdit() {
    const VIEW_EDIT_BY_ACTION = await loadViewEditByAction();
    // Scenario: an action that is not listed is always allowed.  Step: look up an action that is not listed.
    const viewEdit = VIEW_EDIT_BY_ACTION["insert-static-before"];
    // Step: there is no view edit.
    assert.equal(viewEdit, undefined);
}

test("test_VIEW_EDIT_BY_ACTION_maps_a_refusable_action_to_its_view_edit", assertRefusableActionMapsToItsViewEdit);
test("test_VIEW_EDIT_BY_ACTION_has_no_entry_for_an_action_that_a_view_never_refuses", assertUnlistedActionHasNoViewEdit);
