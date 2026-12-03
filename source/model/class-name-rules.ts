import { CLASSDEF_LINE_RE } from './class-lines.ts';

// Proven with Mermaid 12.0.0 by tests/model/class-name-rules-mermaid.test.ts.
const REFUSED_CHARACTER_RE = /[^\p{L}0-9_.-]/u;
// Mermaid puts ".name" into the page CSS, so each part between dots must be a CSS name.
const CSS_NAME_RE = /^-?[\p{L}_][\p{L}0-9_-]*$/u;
const LINK_START_RE = /--|-\./;
// "click", "call" and "href" are refused only as the whole name.
const MERMAID_WORD_RE = /^(?:(end|class|classDef|style|graph|subgraph|flowchart|linkStyle|interpolate|_self|_blank|_parent|_top)(?=$|[-.])|(click|call|href)$)/;

export function findClassNameProblem(name: string): string | null {
    if (/\s/.test(name))
        return 'A class name can not have a space.';
    const refusedCharacter = name.match(REFUSED_CHARACTER_RE);
    if (refusedCharacter)
        return `A class name can not have "${refusedCharacter[0]}". Use letters, digits, "-", "_" and ".".`;
    if (LINK_START_RE.test(name))
        return 'A class name can not have "--" or "-.".';
    if (!name.split('.').every((part) => CSS_NAME_RE.test(part)))
        return 'Each part of a class name between dots must start with a letter or "_".';
    const mermaidWord = name.match(MERMAID_WORD_RE);
    if (mermaidWord)
        return `Mermaid uses "${mermaidWord[0]}" for itself. Use a different name.`;
    return null;
}

export function findClassDefLineProblem(line: string): string | null {
    const classDef = line.match(CLASSDEF_LINE_RE);
    // Mermaid itself refuses a line with no style text.
    if (!classDef)
        return null;
    const [, , name, styleText] = classDef;
    const nameProblem = findClassNameProblem(name);
    if (nameProblem)
        return `Class name "${name}": ${nameProblem}`;
    const styleKeys = styleText.split(',').filter((part) => part.includes(':')).map((part) => part.split(':')[0].trim());
    const isStyleList = styleText.includes(':') && !styleKeys.some((key) => /\s/.test(key));
    if (!isStyleList)
        return `The text after the class name "${name}" is not a style list. A class name can not have a space.`;
    return null;
}
