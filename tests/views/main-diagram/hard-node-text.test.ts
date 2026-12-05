import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress, dispatchShiftEnterKeyPress } from "../../real-input.ts";

interface BlockStyle {
    name: string;
    id: string;
    lines: string[];
    isCodeBlock?: boolean;
}

function getBlockStyles(): BlockStyle[] {
    const classLines = ["  classDef loud fill:#ffd54f,stroke:#000", "  class B_ONE loud"];
    const levelLine = '  %% ==props==: {"blockId":"B_ONE","level":5}';
    return [
        { name: "a_block_with_no_class", id: "B_ONE", lines: ['  B_ONE["x"]'] },
        { name: "a_block_with_a_class", id: "B_ONE", lines: ['  B_ONE["x"]', ...classLines] },
        { name: "a_block_with_a_level", id: "B_ONE", lines: [levelLine, '  B_ONE["x"]'] },
        { name: "a_block_with_a_class_and_a_level", id: "B_ONE", lines: [levelLine, '  B_ONE["x"]', ...classLines] },
        { name: "a_code_block", id: "B_ONE", lines: ['  B_ONE["x"]'], isCodeBlock: true },
        { name: "a_decision", id: "Q_ONE", lines: ['  Q_ONE{"x"}'] },
        { name: "a_choice", id: "Q_CHOICE_ONE", lines: ['  Q_CHOICE_ONE["x"]'] },
    ];
}

function getSemicolonAndCodeTexts(): Record<string, string> {
    return {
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
    };
}

function getSignAndQuoteTexts(): Record<string, string> {
    return {
        and_sign: "&",
        and_sign_code: "&amp;",
        less_than: "<",
        greater_than: ">",
        bold_tag: "<b>x</b>",
        double_quotes: 'say "hi"',
        single_quotes: "it's 'here'",
        one_backtick: "a ` b",
        colon: "a: b",
    };
}

function getKeywordAndArrowTexts(): Record<string, string> {
    return {
        style_line: "style x:#1;",
        class_definition_word: "classDef x:#1;",
        word_end: "end",
        word_subgraph: "subgraph",
        word_click: "click",
        two_percent_signs: "%% note",
        vertical_bar: "a|b",
        arrow: "a --> b",
        other_arrows: "a ==> b -.-> c --- d",
    };
}

function getBracketAndSpaceTexts(): Record<string, string> {
    return {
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
}

function getHardTexts(): Record<string, string> {
    return {
        ...getSemicolonAndCodeTexts(),
        ...getSignAndQuoteTexts(),
        ...getKeywordAndArrowTexts(),
        ...getBracketAndSpaceTexts(),
    };
}

// Types the text into Node text with the keyboard: Shift and Enter start a new line, Enter saves.
async function writeNodeText(id: string, text: string) {
    await dispatchMouseClickOnNode(id);
    await executeExpression("(() => { const input = document.getElementById('nodeTextInput'); input.focus(); input.select(); })()");
    for (const [index, line] of text.split("\n").entries()) {
        if (index > 0)
            await dispatchShiftEnterKeyPress();
        await send("Input.insertText", { text: line });
    }
    await dispatchKeyPress(KeyName.Enter);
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

function createTypedTextTest(style: BlockStyle, text: string): () => Promise<void> {
    async function test_assertShowsTheTypedText(): Promise<void> {
        await resetEditorFixture();
        await setEditorSource(["flowchart TD", ...style.lines].join("\n"));
        const typedText = style.isCodeBlock ? "```\n" + text + "\n```" : text;
        await writeNodeText(style.id, typedText);
        // The field, the main diagram and the phone view show the typed characters; fence lines are not drawn.
        assert.deepEqual(await readShownTexts(style.id), { field: typedText, main: text, phone: text, error: "" });
    }
    return test_assertShowsTheTypedText;
}

function createEmptyTextTest(style: BlockStyle): () => Promise<void> {
    async function test_assertShowsTheNameWhenTheTextIsEmpty(): Promise<void> {
        await resetEditorFixture();
        await setEditorSource(["flowchart TD", ...style.lines].join("\n"));
        await dispatchMouseClickOnNode(style.id);
        await executeExpression("(() => { const input = document.getElementById('nodeTextInput'); input.focus(); input.select(); document.execCommand('delete'); })()");
        await dispatchKeyPress(KeyName.Enter);
        assert.deepEqual(await readShownTexts(style.id), { field: "", main: style.id, phone: style.id, error: "" });
    }
    return test_assertShowsTheNameWhenTheTextIsEmpty;
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    for (const style of getBlockStyles()) {
        for (const [textName, text] of Object.entries(getHardTexts())) {
            test(`test_${style.name}_shows_the_typed_text_with_${textName}`, createTypedTextTest(style, text));
        }
        // A code block always has its fence lines, so its text is never empty.
        if (style.isCodeBlock)
            continue;
        test(`test_${style.name}_shows_its_name_when_the_typed_text_is_empty`, createEmptyTextTest(style));
    }
}

if (import.meta.main) {
    main();
}
