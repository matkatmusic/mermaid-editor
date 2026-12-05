import { test } from "node:test";
import assert from "node:assert/strict";
import { dispatchDiagramRoutes } from "./server-diagram-routes.ts";

function createRequest(method: string, path: string): { req: Request; url: URL } {
    const url = new URL(`http://localhost${path}`);
    const req = new Request(url, { method });
    return { req, url };
}

async function test_assert_unknown_path_gives_no_response() {
    // Step: ask for a path that is not a diagram path.
    const { req, url } = createRequest("GET", "/api/other");
    const response = await dispatchDiagramRoutes(req, url);
    // Step: the function gives no response, so the next route can answer.
    assert.equal(response, undefined);
}

async function test_assert_invalid_diagram_name_gives_400() {
    // Step: ask for a diagram name without the .mmd ending.
    const { req, url } = createRequest("GET", "/api/diagrams/bad-name");
    const response = await dispatchDiagramRoutes(req, url);
    // Step: the answer is 400.
    assert.equal(response?.status, 400);
}

async function test_assert_unsupported_method_on_diagram_gives_no_response() {
    // Step: send DELETE to a valid diagram name.
    const { req, url } = createRequest("DELETE", "/api/diagrams/good.mmd");
    const response = await dispatchDiagramRoutes(req, url);
    // Step: the function gives no response.
    assert.equal(response, undefined);
}

async function test_assert_watch_with_invalid_name_gives_400() {
    // Step: watch a diagram name without the .mmd ending.
    const { req, url } = createRequest("GET", "/api/watch/bad-name");
    const response = await dispatchDiagramRoutes(req, url);
    // Step: the answer is 400.
    assert.equal(response?.status, 400);
}

async function test_assert_watch_with_wrong_method_gives_no_response() {
    // Step: send POST to the watch path.
    const { req, url } = createRequest("POST", "/api/watch/good.mmd");
    const response = await dispatchDiagramRoutes(req, url);
    // Step: the function gives no response.
    assert.equal(response, undefined);
}

test("test_assert_unknown_path_gives_no_response", test_assert_unknown_path_gives_no_response);
test("test_assert_invalid_diagram_name_gives_400", test_assert_invalid_diagram_name_gives_400);
test("test_assert_unsupported_method_on_diagram_gives_no_response", test_assert_unsupported_method_on_diagram_gives_no_response);
test("test_assert_watch_with_invalid_name_gives_400", test_assert_watch_with_invalid_name_gives_400);
test("test_assert_watch_with_wrong_method_gives_no_response", test_assert_watch_with_wrong_method_gives_no_response);
