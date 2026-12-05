import { trimEditorQuotes } from './editor-label-text.ts';

type EditorShape = null | 'brace' | 'hexagon' | 'rect' | 'other';

function getShapeDelimiters() {
    return [
        { open: '{{', close: '}}', shape: 'hexagon' },
        { open: '{', close: '}', shape: 'brace' },
        { open: '([', close: '])', shape: 'other' },
        { open: '[', close: ']', shape: 'rect' },
    ] as const;
}

function parseEditorShapeAndLabel(rest: string) {
    for (const delimiter of getShapeDelimiters()) {
        const startsWithOpen = rest.startsWith(delimiter.open);
        const endsWithClose = rest.endsWith(delimiter.close);
        const isMatch = startsWithOpen && endsWithClose;
        if (isMatch)
            return { shape: delimiter.shape as EditorShape, label: trimEditorQuotes(rest.slice(delimiter.open.length, -delimiter.close.length)) };
    }
    return { shape: null as EditorShape, label: '' };
}

export function parseEditorToken(token: string) {
    const match = token.match(/^([A-Za-z0-9_]+)([\s\S]*)$/);
    if (!match)
        return { id: token, shape: null as EditorShape, label: '' };
    const id = match[1];
    const rest = match[2].trim();
    const { shape, label } = parseEditorShapeAndLabel(rest);
    return { id, shape, label };
}

export function getDeclarationRequirement(id: string) {
    const isChoice = id.startsWith('Q_CHOICE');
    if (isChoice)
        return 'start with "Q_CHOICE" and use bracket shape []';
    const isQuestion = id.startsWith('Q_');
    if (isQuestion)
        return 'start with "Q_" and use diamond shape {} or hexagon shape {{}}';
    const isBlock = id.startsWith('B_');
    if (isBlock)
        return 'start with "B_" and use bracket shape []';
    return 'use "Q_" with diamond shape {} or hexagon shape {{}} for a decision, "Q_CHOICE" with bracket shape [] for a choice, or "B_" with bracket shape [] for a static block';
}

function validateChoiceDeclaration(subject: string, id: string, shape: string, problems: string[]) {
    if (shape !== 'rect')
        problems.push(`${subject} is a choice and must use bracket shape [] (for example, ${id}["Choice"]).`);
}

function validateQuestionDeclaration(subject: string, id: string, shape: string, problems: string[]) {
    const isDecisionShape = shape === 'brace' || shape === 'hexagon';
    if (!isDecisionShape)
        problems.push(`${subject} is a decision and must use diamond shape {} or hexagon shape {{}} (for example, ${id}{{"Decision"}}).`);
}

function validateBlockDeclaration(subject: string, id: string, shape: string, problems: string[]) {
    if (shape !== 'rect')
        problems.push(`${subject} is a static block and must use bracket shape [] (for example, ${id}["Block"]).`);
}

function validateDeclarationByPrefix(subject: string, id: string, shape: string, problems: string[]) {
    const isChoice = id.startsWith('Q_CHOICE');
    if (isChoice)
        return validateChoiceDeclaration(subject, id, shape, problems);
    const isQuestion = id.startsWith('Q_');
    if (isQuestion)
        return validateQuestionDeclaration(subject, id, shape, problems);
    const isBlock = id.startsWith('B_');
    if (isBlock)
        return validateBlockDeclaration(subject, id, shape, problems);
    problems.push(`${subject} has a non-compliant prefix; it must ${getDeclarationRequirement(id)}.`);
}

export function validateDeclaration(id: string, shape: 'brace' | 'hexagon' | 'rect' | 'other', lineNumber: number, problems: string[]) {
    const subject = `Line ${lineNumber}: id "${id}"`;
    if (shape === 'other') {
        problems.push(`${subject} uses unsupported rounded/stadium shape; it must ${getDeclarationRequirement(id)}.`);
        return;
    }
    validateDeclarationByPrefix(subject, id, shape, problems);
}
