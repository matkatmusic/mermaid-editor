import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { openDiagram } from "./phonePastTextContrastHelpers.ts";

async function assertChoiceCountIsEasyToReadInLightSetting() {
    await openDiagram();
    const colors = await executeExpression<string[]>(`(() => {
        document.body.classList.remove('dark');
        return [getComputedStyle(document.querySelector('#phoneDiagram .phone-choice-count')).color, getComputedStyle(document.getElementById('phoneOutput')).backgroundColor];
    })()`);
    assert.deepEqual(colors, ["rgb(0, 0, 0)", "rgb(255, 255, 255)"]);
}

function registerPhonePastTextContrastChoiceCountTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_the_choice_count_of_an_open_decision_is_easy_to_read_in_the_light_setting", assertChoiceCountIsEasyToReadInLightSetting);
}

describe("phone past text contrast choice count", registerPhonePastTextContrastChoiceCountTests);
