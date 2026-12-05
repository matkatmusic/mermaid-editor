import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { openNotesDiagram, toggleNoteMark } from "./phone-notes-helpers.ts";

function getLuminanceScript(): string {
    return `
        const luminance = (color) => {
            const [red, green, blue] = color.match(/[\\d.]+/g).slice(0, 3).map(Number).map((part) => part / 255)
                .map((part) => part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
            return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
        };`;
}

function getNoteContrastExpression(isDark: boolean): string {
    return `(() => {
        document.body.classList.toggle('dark', ${isDark});
        const note = document.querySelector('#phoneDiagram .phone-note[data-note-of="B_A"]');
        ${getLuminanceScript()}
        let element = note;
        while (getComputedStyle(element).backgroundColor === 'rgba(0, 0, 0, 0)')
            element = element.parentElement;
        const levels = [luminance(getComputedStyle(note).color), luminance(getComputedStyle(element).backgroundColor)].sort((a, b) => b - a);
        return (levels[0] + 0.05) / (levels[1] + 0.05);
    })()`;
}

async function assertNoteTextIsEasyToRead(isDark: boolean) {
    // The lowest contrast that is easy to read, for normal text.
    const readableContrast = 4.5;
    await openNotesDiagram();
    await toggleNoteMark("B_A", 1);
    const contrast = await executeExpression<number>(getNoteContrastExpression(isDark));
    assert.ok(contrast >= readableContrast, `contrast ${contrast}`);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    for (const [settingName, isDark] of [["dark", true], ["light", false]] as const) {
        test(`test_the_note_text_is_easy_to_read_in_the_${settingName}_setting`, assertNoteTextIsEasyToRead.bind(null, isDark));
    }
}

if (import.meta.main) {
    main();
}
