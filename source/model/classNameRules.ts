import { getClassDefLinePattern } from './classLines.ts';

function getClassNameRegexes() {
    // Proven with Mermaid 12.0.0 by tests/model/class-name-rules-mermaid.test.ts.
    const refusedCharacterRegex = /[^\p{L}0-9_.-]/u;
    // Mermaid puts ".name" into the page CSS, so each part between dots must be a CSS name.
    const cssNameRegex = /^-?[\p{L}_][\p{L}0-9_-]*$/u;
    const linkStartRegex = /--|-\./;
    // "click", "call" and "href" are refused only as the whole name.
    const mermaidWordRegex = /^(?:(end|class|classDef|style|graph|subgraph|flowchart|linkStyle|interpolate|_self|_blank|_parent|_top)(?=$|[-.])|(click|call|href)$)/;
    const whitespaceRegex = /\s/;
    return { refusedCharacterRegex, cssNameRegex, linkStartRegex, mermaidWordRegex, whitespaceRegex };
}

function findClassNameCharacterProblem(name: string): string | null {
    const { refusedCharacterRegex, linkStartRegex, whitespaceRegex } = getClassNameRegexes();
    const hasSpace = whitespaceRegex.test(name);
    if (hasSpace)
        return 'A class name can not have a space.';
    const refusedCharacter = name.match(refusedCharacterRegex);
    if (refusedCharacter)
        return `A class name can not have "${refusedCharacter[0]}". Use letters, digits, "-", "_" and ".".`;
    const hasLinkStart = linkStartRegex.test(name);
    if (hasLinkStart)
        return 'A class name can not have "--" or "-.".';
    return null;
}

function isEveryDotPartCssName(name: string): boolean {
    const { cssNameRegex } = getClassNameRegexes();
    let everyPartIsCssName = true;
    for (const part of name.split('.')) {
        const partIsCssName = cssNameRegex.test(part);
        if (!partIsCssName)
            everyPartIsCssName = false;
    }
    return everyPartIsCssName;
}

function findMermaidWordProblem(name: string): string | null {
    const { mermaidWordRegex } = getClassNameRegexes();
    const mermaidWord = name.match(mermaidWordRegex);
    if (mermaidWord)
        return `Mermaid uses "${mermaidWord[0]}" for itself. Use a different name.`;
    return null;
}

export function findClassNameProblem(name: string): string | null {
    const characterProblem = findClassNameCharacterProblem(name);
    if (characterProblem)
        return characterProblem;
    const everyPartIsCssName = isEveryDotPartCssName(name);
    if (!everyPartIsCssName)
        return 'Each part of a class name between dots must start with a letter or "_".';
    return findMermaidWordProblem(name);
}

function getStyleKeys(styleText: string): string[] {
    const styleKeys: string[] = [];
    for (const part of styleText.split(',')) {
        const partHasColon = part.includes(':');
        if (partHasColon) {
            const key = part.split(':')[0].trim();
            styleKeys.push(key);
        }
    }
    return styleKeys;
}

function isStyleList(styleText: string): boolean {
    const { whitespaceRegex } = getClassNameRegexes();
    let anyKeyHasSpace = false;
    for (const key of getStyleKeys(styleText)) {
        const keyHasSpace = whitespaceRegex.test(key);
        if (keyHasSpace)
            anyKeyHasSpace = true;
    }
    const styleTextHasColon = styleText.includes(':');
    return styleTextHasColon && !anyKeyHasSpace;
}

export function findClassDefLineProblem(line: string): string | null {
    const classDef = line.match(getClassDefLinePattern());
    // Mermaid itself refuses a line with no style text.
    if (!classDef)
        return null;
    const [, , name, styleText] = classDef;
    const nameProblem = findClassNameProblem(name);
    if (nameProblem)
        return `Class name "${name}": ${nameProblem}`;
    const styleTextIsStyleList = isStyleList(styleText);
    if (!styleTextIsStyleList)
        return `The text after the class name "${name}" is not a style list. A class name can not have a space.`;
    return null;
}
