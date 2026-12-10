import { test } from 'node:test';
import { registerBrowserHooks } from '../../../tests/browserHarness.ts';
import { openEditorDrawer } from '../../../tests/editorHelpers.ts';
import { FilteredRouteViewChoice, selectFilteredRouteView, dispatchMouseClickAndWaitForRender } from '../../../tests/filteredRouteViewHelpers.ts';
import { getNoNodeIds, getYesNodeIds, assertShown, loadFullDiagram } from '../../../tests/actions/navigation/filteredRouteViewDownstreamHelpers.ts';

async function assertOnePathChoiceShowsTheFirstPath(): Promise<void> {
    // Scenario: choosing the one path view shows only the blocks of the first path.
    await loadFullDiagram();
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await assertShown(getYesNodeIds());
}

async function assertNextButtonShowsTheSecondPath(): Promise<void> {
    // Scenario: the next button of the one path view moves from the first path to the second path.
    await loadFullDiagram();
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    await assertShown(getNoNodeIds());
}

async function assertPreviousButtonShowsTheFirstPathAgain(): Promise<void> {
    // Scenario: the previous button of the one path view moves from the second path back to the first path.
    await loadFullDiagram();
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    await dispatchMouseClickAndWaitForRender('#previousViewPathBtn');
    await assertShown(getYesNodeIds());
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_applyFilteredRouteViewChoice_shows_the_first_path_for_the_one_path_choice', assertOnePathChoiceShowsTheFirstPath);
    test('test_moveToNextViewPath_shows_the_second_path', assertNextButtonShowsTheSecondPath);
    test('test_moveToPreviousViewPath_shows_the_first_path_again', assertPreviousButtonShowsTheFirstPathAgain);
}

if (import.meta.main) {
    main();
}
