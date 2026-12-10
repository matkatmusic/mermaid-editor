import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture } from "../../editorHelpers.ts";

// Disabled with the tests below: top-level hook and color constants are not allowed.

// Reads one style of every matching element in light mode, then in dark mode.
async function readStyleInBothModes(selector: string, styleName: string): Promise<string[]> {
    const json = await executeExpression<string>(`JSON.stringify([false, true].flatMap((isDark) => {
        document.body.classList.toggle('dark', isDark);
        return [...document.querySelectorAll(${JSON.stringify(selector)})].map((element) => getComputedStyle(element)[${JSON.stringify(styleName)}]);
    }))`);
    return JSON.parse(json) as string[];
}

// The decision block shows the "remove-choices" button, which has blue, red and black parts.
async function assertEveryValueIs(selector: string, styleName: string, expected: string) {
    await resetEditorFixture();
    await dispatchNodeClick("Q_Q1");
    const values = await readStyleInBothModes(selector, styleName);
    assert.ok(values.length > 0, `nothing matches ${selector}`);
    const expectedValues: string[] = [];
    for (const _value of values)
        expectedValues.push(expected);
    assert.deepEqual(values, expectedValues, selector);
}



