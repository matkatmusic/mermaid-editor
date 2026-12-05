import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
import { executeExpression } from "../cdp.ts";
import { resetEditorFixture } from "../editor-helpers.ts";
import { findClassNameProblem } from "../../source/model/class-name-rules.ts";

function getReservedWords(): string[] {
    return ["end", "default", "class", "classDef", "style", "graph", "subgraph", "flowchart", "flowchart-elk", "swimlane", "click", "linkStyle", "call", "href", "interpolate", "_self", "_blank", "_parent", "_top", "accTitle", "accDescr", "direction"];
}

function getCandidateNames(): string[] {
    const words = getReservedWords();
    const names = [
        "a", "A1", "1a", "123", "my-class", "my_class", "my.class", "high-level", "-a", "a-", "a--b", "a-.b", "a..b", ".a", "a.", "_a", "é", "aé", "中", "Ünï",
        "-1", "_1", "-", "_", "a1.b", "a.1", "a.-1", "a.-b", "a._b", "a.-", "a-1", "a_.b", "a.b.c", "a__b", "-_a", "a.class", "o--o", "x--",
        "my class", "a:b", "a,b", 'a"b', "a'b", "a$b", "a/b", "a(b", "a=b", "a*b", "a&b", "a!b", "a?b", "a<b", "a>b", "a%b", "a;b", "a|b", "a{b", "a[b", "a@b", "a~b", "a^b", "a`b",
        ...words,
    ];
    for (const word of words) {
        names.push(word + "-x", word + ".x", word + "x", word + "_x", "x-" + word, "x." + word);
    }
    return names;
}

function getRenderShapeFillScript(): string {
    return `async function renderShapeFill(renderId, text) {
        return mermaid.render(renderId, text).then(({ svg }) => {
            const holder = document.createElement('div');
            holder.innerHTML = svg;
            document.body.append(holder);
            const shapeFill = getComputedStyle(holder.querySelector('[id*="flowchart-B_A-"] rect')).fill;
            holder.remove();
            return shapeFill;
        }, () => 'error');
    }`;
}

function getIsColoredScript(): string {
    return `async function isColoredWith(name, use) {
        const text = 'flowchart TD\\n  B_A["a"]\\n  classDef ' + name + ' fill:#d9ff1a\\n  ' + use;
        const fill = await renderShapeFill('nameRule' + (renderIndex++), text);
        document.querySelectorAll('[id^="dnameRule"], [id^="inameRule"]').forEach((element) => element.remove());
        return fill === 'rgb(217, 255, 26)';
    }`;
}

function getColoredNamesScript(names: string[]): string {
    return `const coloredNames = [];
    for (const name of ${JSON.stringify(names)}) {
        let coloredUses = 0;
        for (const use of ['class B_A ' + name, 'B_A:::' + name]) {
            if (await isColoredWith(name, use))
                coloredUses++;
        }
        if (coloredUses === 2)
            coloredNames.push(name);
    }
    return coloredNames;`;
}

// True when Mermaid gives the block its class color, for a class line and for ":::".
function readNamesThatMermaidColors(names: string[]): Promise<string[]> {
    const script = `(async () => {
        let renderIndex = 0;
        ${getRenderShapeFillScript()}
        ${getIsColoredScript()}
        ${getColoredNamesScript(names)}
    })()`;
    return executeExpression<string[]>(script);
}

function listNamesAcceptedByNameRule(names: string[]): string[] {
    const acceptedNames: string[] = [];
    for (const name of names) {
        const isAccepted = findClassNameProblem(name) === null;
        if (isAccepted)
            acceptedNames.push(name);
    }
    return acceptedNames;
}

async function assertNameRuleMatchesMermaidColoring(): Promise<void> {
    await resetEditorFixture();
    const names = getCandidateNames();
    assert.deepEqual(listNamesAcceptedByNameRule(names), await readNamesThatMermaidColors(names));
}

function registerNameRuleTests(): void {
    registerBrowserHooks(import.meta.url);
    test("test_the_name_rule_accepts_a_name_exactly_when_mermaid_colors_the_block_with_it", assertNameRuleMatchesMermaidColoring);
}

describe("class name rules match mermaid", registerNameRuleTests);
