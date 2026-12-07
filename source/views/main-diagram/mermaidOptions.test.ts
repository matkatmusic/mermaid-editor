import { test } from "node:test";
import assert from "node:assert/strict";
import { getMermaidOptions, isDarkTheme } from "./mermaidOptions.ts";
import { getLabelMarginX } from "../../model/nodeSizePaddings.ts";

function executeWithFakeDocument(isDark: boolean, run: () => void) {
    const previousDocument = globalThis.document;
    globalThis.document = {
        createElement: () => ({ style: {}, getBoundingClientRect: () => ({ width: 700 }), remove: () => {} }),
        body: { appendChild: () => {}, classList: { contains: (name: string) => isDark && name === "dark" } },
    } as unknown as Document;
    try {
        run();
    }
    finally {
        globalThis.document = previousDocument;
    }
}

function assertThemeIsDark() {
    assert.equal(isDarkTheme(), true);
}

function assertThemeIsNotDark() {
    assert.equal(isDarkTheme(), false);
}

function assertWrapWidthIsProbeWidthMinusMargins() {
    const options = getMermaidOptions();
    assert.equal(options.flowchart.wrappingWidth, 700 - 2 * getLabelMarginX());
    assert.equal(options.theme, "default");
}

function assertOptionsUseDarkTheme() {
    const options = getMermaidOptions();
    assert.equal(options.theme, "dark");
    assert.equal(options.themeVariables.primaryColor, "#ececff");
}

function test_isDarkTheme_reads_the_dark_class_of_the_body() {
    // Scenario: the theme is dark exactly when the body has the dark class.
    executeWithFakeDocument(true, assertThemeIsDark);
    executeWithFakeDocument(false, assertThemeIsNotDark);
}

function test_getMermaidOptions_wraps_labels_at_the_probe_width_minus_both_margins() {
    // Scenario: the wrap width is the probe width minus two side margins.
    executeWithFakeDocument(false, assertWrapWidthIsProbeWidthMinusMargins);
}

function test_getMermaidOptions_uses_the_dark_theme_for_a_dark_body() {
    // Scenario: a dark body gives the dark theme and its colors.
    executeWithFakeDocument(true, assertOptionsUseDarkTheme);
}

test("test_isDarkTheme_reads_the_dark_class_of_the_body", test_isDarkTheme_reads_the_dark_class_of_the_body);
test("test_getMermaidOptions_wraps_labels_at_the_probe_width_minus_both_margins", test_getMermaidOptions_wraps_labels_at_the_probe_width_minus_both_margins);
test("test_getMermaidOptions_uses_the_dark_theme_for_a_dark_body", test_getMermaidOptions_uses_the_dark_theme_for_a_dark_body);
