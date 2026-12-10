import { readFileSync } from "node:fs";
import { join } from "node:path";

export function getEditorFixtureName(): string {
    return "say-something-or-let-it-go.mmd";
}
// Saves no longer write the retired typeColors/nodeTypes metadata, so the fixture must not carry them either.
export function loadEditorFixtureSource(): string {
    const rawSource = readFileSync(join(process.cwd(), "..", "diagrams", getEditorFixtureName()), "utf8");
    const sourceWithoutRetiredMetadata = rawSource.replace(/,"typeColors":\{[^}]*\},"nodeTypes":\{[^}]*\}/, "");
    // Every save writes the file format version, so an undo back to the first state has it too.
    return sourceWithoutRetiredMetadata.replace('%% {"lastSelectedNodeId"', '%% {"fileFormatVersion":2,"lastSelectedNodeId"');
}

export function getScrollFixtureName(): string {
    return "accountability.mmd";
}

export function loadScrollFixtureSource(): string {
    return readFileSync(join(process.cwd(), "..", "diagrams", getScrollFixtureName()), "utf8");
}

export function getSearchFixtureSource(): string {
    return 'flowchart TD\n  B_START["Start"]\n  Q_FIRST{"First decision"}\n  Q_CHOICE_FIRST_YES["Yes"]\n  Q_CHOICE_FIRST_NO["No"]\n  B_MIDDLE["Middle"]\n  Q_SECOND{"Second decision"}\n  Q_CHOICE_SECOND_YES["Yes"]\n  Q_CHOICE_SECOND_NO["No"]\n  B_START --> Q_FIRST\n  Q_FIRST --> Q_CHOICE_FIRST_YES --> B_MIDDLE --> Q_SECOND\n  Q_FIRST --> Q_CHOICE_FIRST_NO\n  Q_SECOND --> Q_CHOICE_SECOND_YES\n  Q_SECOND --> Q_CHOICE_SECOND_NO';
}
