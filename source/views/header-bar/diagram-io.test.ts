// Disabled for task #127: tests that only check source text are not wanted.
// import { test } from "node:test";
// import assert from "node:assert/strict";
// import { readFileSync } from "node:fs";
// import { join } from "node:path";

// test("test_diagram_io_load_diagram_stores_loaded_name_in_session_storage", () => {
//   const source = readFileSync(join(import.meta.dirname, "diagram-load.ts"), "utf8");
//   assert.ok(source.includes("state.currentName = name;\n  // sessionStorage.setItem('loadedDiagram', name);"));
// });

// Disabled: the page modules need a page. The browser test is in tests/views/header-bar/diagram-io.test.ts.
// import { test } from "node:test";
// import assert from "node:assert/strict";

// test("test_showDecisionCounter_writes_the_current_and_total_decision_numbers", async () => {
//     // Scenario: showDecisionCounter puts the current number and the total number in the decision counter.
//     // Step: stand-ins replace the browser objects that the imported modules use when they load.
//     const createStandInElement = () => ({ textContent: "", style: {}, append: () => {}, appendChild: () => {}, insertAdjacentHTML: () => {}, addEventListener: () => {}, remove: () => {}, getBoundingClientRect: () => ({ width: 0 }) });
//     const previousDocument = globalThis.document;
//     const previousMermaid = (globalThis as any).mermaid;
//     globalThis.document = {
//         createElement: createStandInElement,
//         getElementById: createStandInElement,
//         querySelector: createStandInElement,
//         head: createStandInElement(),
//         body: createStandInElement(),
//     } as unknown as Document;
//     (globalThis as any).mermaid = { initialize: () => {} };
//     // Step: load the modules, then put the previous objects back.
//     const { showDecisionCounter } = await import("./diagram-io.ts");
//     const { decisionCounter } = await import("../../app/dom.ts");
//     globalThis.document = previousDocument;
//     (globalThis as any).mermaid = previousMermaid;
//     // Step: show decision 2 of 5.
//     showDecisionCounter(2, 5);
//     // Step: the counter holds both numbers.
//     assert.equal(decisionCounter.textContent, "2 / 5");
// });
