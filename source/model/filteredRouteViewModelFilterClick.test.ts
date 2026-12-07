import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addFilterClick } from './filteredRouteViewModelFilterClick.ts';

function assertFilterClickOffTheRouteIsAddedToTheList() {
    assert.deepEqual(addFilterClick(['B'], ['A', 'B'], 'D'), ['B', 'D']);
}
test('test_filter_click_off_the_route_is_added_to_the_list', assertFilterClickOffTheRouteIsAddedToTheList);

function assertFilterClickOnTheLatestBlockChangesNothing() {
    const clickedIds = ['B', 'D'];
    assert.equal(addFilterClick(clickedIds, ['A', 'B', 'C', 'D'], 'D'), clickedIds);
}
test('test_filter_click_on_the_latest_block_changes_nothing', assertFilterClickOnTheLatestBlockChangesNothing);

function assertFilterClickOnTheRouteDropsTheLaterClicks() {
    // C was never clicked; the clicks after it are B's later ones.
    assert.deepEqual(addFilterClick(['B', 'D', 'E'], ['A', 'B', 'C', 'D', 'E'], 'C'), ['B', 'C']);
}
test('test_filter_click_on_the_route_drops_the_later_clicks', assertFilterClickOnTheRouteDropsTheLaterClicks);
