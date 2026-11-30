import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { clickNodeWithMouse, KeyName, pressKey, pressShiftEnter } from "../../real-input.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

interface BlockStyle {
    name: string;
    id: string;
    lines: string[];
    isCodeBlock?: boolean;
}

const CLASS_LINES = ["  classDef loud fill:#ffd54f,stroke:#000", "  class B_ONE loud"];
const LEVEL_LINE = '  %% ==props==: {"blockId":"B_ONE","level":5}';
const BLOCK_STYLES: BlockStyle[] = [
    { name: "a_block_with_no_class", id: "B_ONE", lines: ['  B_ONE["x"]'] },
    { name: "a_block_with_a_class", id: "B_ONE", lines: ['  B_ONE["x"]', ...CLASS_LINES] },
    { name: "a_block_with_a_level", id: "B_ONE", lines: [LEVEL_LINE, '  B_ONE["x"]'] },
    { name: "a_block_with_a_class_and_a_level", id: "B_ONE", lines: [LEVEL_LINE, '  B_ONE["x"]', ...CLASS_LINES] },
    { name: "a_code_block", id: "B_ONE", lines: ['  B_ONE["x"]'], isCodeBlock: true },
    { name: "a_decision", id: "Q_ONE", lines: ['  Q_ONE{"x"}'] },
    { name: "a_choice", id: "Q_CHOICE_ONE", lines: ['  Q_CHOICE_ONE["x"]'] },
];

const HARD_TEXTS: Record<string, string> = {
    last_semicolon: "done;",
    bracket_and_semicolon: "go();",
    brace_and_semicolon: "};",
    number_sign: "#",
    color_code: "#fff;",
    backtick_code: "#96;",
    quote_code: "#quot;",
    number_sign_code: "#35;",
    backslash_and_n: "a\\nb",
    line_break_tag: "a<br/>b",
    and_sign: "&",
    and_sign_code: "&amp;",
    less_than: "<",
    greater_than: ">",
    bold_tag: "<b>x</b>",
    double_quotes: 'say "hi"',
    single_quotes: "it's 'here'",
    one_backtick: "a ` b",
    colon: "a: b",
    style_line: "style x:#1;",
    class_definition_word: "classDef x:#1;",
    word_end: "end",
    word_subgraph: "subgraph",
    word_click: "click",
    two_percent_signs: "%% note",
    vertical_bar: "a|b",
    arrow: "a --> b",
    other_arrows: "a ==> b -.-> c --- d",
    brackets: "( ) [ ] { }",
    brackets_in_wrong_order: "}]) {[(",
    two_spaces: "two  spaces",
    leading_spaces: "  leading",
    trailing_spaces: "trailing  ",
    empty_line: "first\n\nthird",
    long_line: "abcd ".repeat(40).slice(0, 199) + "x",
    letters_from_other_languages: "ĄČĘ éàü 漢字 Ω",
    emoji: "ok 🚀👩‍💻",
};

// Types the text into Node text with the keyboard: Shift and Enter start a new line, Enter saves.
async function typeNodeText(id: string, text: string) {
    await clickNodeWithMouse(id);
    await executeExpression("(() => { const input = document.getElementById('nodeTextInput'); input.focus(); input.select(); })()");
    for (const [index, line] of text.split("\n").entries()) {
        if (index > 0)
            await pressShiftEnter();
        await send("Input.insertText", { text: line });
    }
    await pressKey(KeyName.Enter);
}

async function readShownTexts(id: string) {
    return await executeExpression(`(() => {
        const mainBlock = document.querySelector('#diagram g.node[id*="flowchart-${id}-"]');
        const phoneBlock = document.querySelector('#phoneDiagram [data-node-id="${id}"]');
        return {
            field: document.getElementById('nodeTextInput').value,
            main: mainBlock ? readMainDrawnText(mainBlock) : 'no block in the main diagram',
            phone: phoneBlock ? readPhoneDrawnText(phoneBlock) : 'no block in the phone view',
            error: document.getElementById('error').textContent,
        };
    })()`);
}

for (const style of BLOCK_STYLES) {
    for (const [textName, text] of Object.entries(HARD_TEXTS)) {
        test(`test_${style.name}_shows_the_typed_text_with_${textName}`, async () => {
            await resetEditorFixture();
            await setEditorSource(["flowchart TD", ...style.lines].join("\n"));
            const typedText = style.isCodeBlock ? "```\n" + text + "\n```" : text;
            await typeNodeText(style.id, typedText);
            // The field, the main diagram and the phone view show the typed characters; fence lines are not drawn.
            assert.deepEqual(await readShownTexts(style.id), { field: typedText, main: text, phone: text, error: "" });
        });
    }
    // A code block always has its fence lines, so its text is never empty.
    if (style.isCodeBlock)
        continue;
    test(`test_${style.name}_shows_its_name_when_the_typed_text_is_empty`, async () => {
        await resetEditorFixture();
        await setEditorSource(["flowchart TD", ...style.lines].join("\n"));
        await clickNodeWithMouse(style.id);
        await executeExpression("(() => { const input = document.getElementById('nodeTextInput'); input.focus(); input.select(); document.execCommand('delete'); })()");
        await pressKey(KeyName.Enter);
        assert.deepEqual(await readShownTexts(style.id), { field: "", main: style.id, phone: style.id, error: "" });
    });
}
