import { resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

function getNodeLines(): string[] {
    return [
        "flowchart TD",
        '  B_START["Start"]',
        '  Q_DIAMOND{"Diamond?"}',
        '  Q_HEX{{"Hex } and }} ?"}}',
        '  Q_CHOICE_DIAMOND_YES["Yes"]',
        '  Q_CHOICE_DIAMOND_NO["No"]',
        '  Q_CHOICE_HEX_YES["Yes"]',
        '  Q_CHOICE_HEX_NO["No"]',
        '  B_END["End"]',
    ];
}

function getSource(): string {
    const edgeLines = [
        "  B_START --> Q_DIAMOND",
        "  Q_DIAMOND --> Q_CHOICE_DIAMOND_YES --> Q_HEX",
        "  Q_DIAMOND --> Q_CHOICE_DIAMOND_NO --> B_END",
        "  Q_HEX --> Q_CHOICE_HEX_YES --> B_END",
        "  Q_HEX --> Q_CHOICE_HEX_NO --> B_END",
    ];
    return [...getNodeLines(), ...edgeLines].join("\n");
}

export async function loadFixture() {
    await resetEditorFixture();
    await setEditorSource(getSource());
    // await waitMilliseconds(600);
}
