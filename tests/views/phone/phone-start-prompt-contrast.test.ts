import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const TWO_START_NODES = 'flowchart TD\n  B_FIRST["First"]\n  B_SECOND["Second"]\n  B_END["End"]\n  B_FIRST --> B_END\n  B_SECOND --> B_END';
// The lowest contrast that is easy to read, for normal text.
const READABLE_CONTRAST = 4.5;

// The contrast of the prompt text against the first painted background behind it.
function measurePromptContrast(isDark: boolean) {
    return executeExpression<number>(`(() => {
        document.body.classList.toggle('dark', ${isDark});
        const prompt = document.getElementById('phoneStartPrompt');
        const luminance = (color) => {
            const [red, green, blue] = color.match(/[\\d.]+/g).slice(0, 3).map(Number).map((part) => part / 255)
                .map((part) => part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
            return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
        };
        let element = prompt;
        while (getComputedStyle(element).backgroundColor === 'rgba(0, 0, 0, 0)')
            element = element.parentElement;
        const levels = [luminance(getComputedStyle(prompt).color), luminance(getComputedStyle(element).backgroundColor)].sort((a, b) => b - a);
        return (levels[0] + 0.05) / (levels[1] + 0.05);
    })()`);
}

for (const [settingName, isDark] of [["dark", true], ["light", false]] as const) {
    test(`test_phone_start_prompt_is_easy_to_read_in_the_${settingName}_setting`, async () => {
        await resetEditorFixture();
        await setEditorSource(TWO_START_NODES);
        const contrast = await measurePromptContrast(isDark);
        assert.ok(contrast >= READABLE_CONTRAST, `contrast ${contrast}`);
    });
}
