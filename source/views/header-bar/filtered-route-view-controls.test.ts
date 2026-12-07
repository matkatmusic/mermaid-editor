import { expect, mock, test } from "bun:test";
import type { PathDiagram } from "../../model/path-diagram.ts";

function createFakeDom() {
    return {
        filteredRouteViewControls: { hidden: false },
        downstreamViewControls: { hidden: false },
        filteredRouteViewSelect: { value: "", disabled: false },
        backDownstreamViewBtn: { disabled: false },
        functionsOnlyToggle: { disabled: false },
        copyPathCommandBtn: { disabled: false },
        copyDownstreamCommandBtn: { disabled: false },
        previousViewPathBtn: { disabled: false },
        nextViewPathBtn: { disabled: false },
        viewPathLabel: { textContent: "" },
    };
}

function mockModulesWithFakeValues(fakeDom: ReturnType<typeof createFakeDom>, filteredRouteView: unknown, loadedPath: string | null, neighbourDigits: number[] | null) {
    function createDomModule() {
        return fakeDom;
    }
    function createStateModule() {
        return { state: { filteredRouteView, loadedPath, functionsOnly: false } };
    }
    function findFakeNeighbourDigits() {
        return neighbourDigits;
    }
    function createNeighbourDigitsModule() {
        return { findNeighbourDigits: findFakeNeighbourDigits };
    }
    mock.module("../../app/dom.ts", createDomModule);
    mock.module("../../app/state.ts", createStateModule);
    mock.module("../../model/pathNeighbourDigits.ts", createNeighbourDigitsModule);
}

async function loadFilteredRouteViewControlsWithFakeDom(filteredRouteView: unknown, loadedPath: string | null, neighbourDigits: number[] | null) {
    const fakeDom = createFakeDom();
    mockModulesWithFakeValues(fakeDom, filteredRouteView, loadedPath, neighbourDigits);
    const { renderFilteredRouteViewControls, renderPathNumber } = await import(`./filtered-route-view-controls.ts?load=${crypto.randomUUID()}`);
    return { renderFilteredRouteViewControls, renderPathNumber, fakeDom };
}

async function assertOnePathViewShowsOnlyTheOnePathControls() {
    // Scenario: in the one-path view, the one-path controls show and the downstream controls hide.
    // load the module with a one-path view and a loaded file.
    const onePathView = { kind: "onePath", clickedIds: [], clickHistory: [] };
    const { renderFilteredRouteViewControls, fakeDom } = await loadFilteredRouteViewControlsWithFakeDom(onePathView, "diagram.mmd", null);
    // render the controls.
    renderFilteredRouteViewControls();
    // the one-path controls show.
    expect(fakeDom.filteredRouteViewControls.hidden).toBe(false);
    // the downstream controls hide.
    expect(fakeDom.downstreamViewControls.hidden).toBe(true);
    // the select shows the view kind.
    expect(fakeDom.filteredRouteViewSelect.value).toBe("onePath");
    // the functions-only toggle is disabled while a view is set.
    expect(fakeDom.functionsOnlyToggle.disabled).toBe(true);
}

async function assertDownstreamCopyButtonNeedsAClickedRoute() {
    // Scenario: the downstream copy button stays disabled until a route is clicked.
    // load the module with a downstream view that has no clicks and a loaded file.
    const downstreamView = { kind: "downstream", clickedIds: [], clickHistory: [] };
    const { renderFilteredRouteViewControls, fakeDom } = await loadFilteredRouteViewControlsWithFakeDom(downstreamView, "diagram.mmd", null);
    // render the controls.
    renderFilteredRouteViewControls();
    // the path copy button is enabled because a file is loaded.
    expect(fakeDom.copyPathCommandBtn.disabled).toBe(false);
    // the downstream copy button is disabled because no route is clicked.
    expect(fakeDom.copyDownstreamCommandBtn.disabled).toBe(true);
}

async function assertNoViewDisablesCopyButtonsWithoutAFile() {
    // Scenario: with no view and no loaded file, both copy buttons are disabled.
    // the select shows "all".
    // load the module with no view and no loaded file.
    const { renderFilteredRouteViewControls, fakeDom } = await loadFilteredRouteViewControlsWithFakeDom(null, null, null);
    // render the controls.
    renderFilteredRouteViewControls();
    // both copy buttons are disabled.
    expect(fakeDom.copyPathCommandBtn.disabled).toBe(true);
    expect(fakeDom.copyDownstreamCommandBtn.disabled).toBe(true);
    // the select shows "all".
    expect(fakeDom.filteredRouteViewSelect.value).toBe("all");
}

async function assertPathNumberShowsLabelAndEnablesNeighbourButtons() {
    // Scenario: the path label shows the hex number.
    // the neighbour buttons enable when a neighbour exists.
    // load the module with a neighbour path that exists.
    const { renderPathNumber, fakeDom } = await loadFilteredRouteViewControlsWithFakeDom(null, null, [1, 0]);
    // render the path number for digits 1 and 10.
    const diagram: PathDiagram = { startIds: [], edges: [], decisionIds: [] };
    renderPathNumber(diagram, [1, 10]);
    // the label shows the hex number.
    expect(fakeDom.viewPathLabel.textContent).toBe("Path 0x1A");
    // both neighbour buttons are enabled.
    expect(fakeDom.previousViewPathBtn.disabled).toBe(false);
    expect(fakeDom.nextViewPathBtn.disabled).toBe(false);
}

async function assertPathNumberDisablesNeighbourButtonsWithoutNeighbours() {
    // Scenario: the neighbour buttons disable when no neighbour path exists.  load the module with no neighbour path.
    const { renderPathNumber, fakeDom } = await loadFilteredRouteViewControlsWithFakeDom(null, null, null);
    // render the path number.
    const diagram: PathDiagram = { startIds: [], edges: [], decisionIds: [] };
    renderPathNumber(diagram, [0]);
    // both neighbour buttons are disabled.
    expect(fakeDom.previousViewPathBtn.disabled).toBe(true);
    expect(fakeDom.nextViewPathBtn.disabled).toBe(true);
}

test("test_renderFilteredRouteViewControls_one_path_view_shows_only_the_one_path_controls", assertOnePathViewShowsOnlyTheOnePathControls);
test("test_renderFilteredRouteViewControls_downstream_copy_button_needs_a_clicked_route", assertDownstreamCopyButtonNeedsAClickedRoute);
test("test_renderFilteredRouteViewControls_no_view_and_no_file_disables_copy_buttons", assertNoViewDisablesCopyButtonsWithoutAFile);
test("test_renderPathNumber_shows_hex_label_and_enables_neighbour_buttons", assertPathNumberShowsLabelAndEnablesNeighbourButtons);
test("test_renderPathNumber_disables_neighbour_buttons_without_neighbours", assertPathNumberDisablesNeighbourButtonsWithoutNeighbours);
