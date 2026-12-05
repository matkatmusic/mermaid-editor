/* Disabled for task #128: split out of tests/app/server.spec.ts.
   Lost with the test of startTestServer: no test shows that a server from startTestServer stops when its starter is killed.
import { test, expect, onTestFinished } from "bun:test";

// The command text must match too, so a reused process number never counts.
// function isRunning(processId, commandMarker) {
function isRunning(processId: number, commandMarker: string) {
  const listing = Bun.spawnSync(["ps", "-p", String(processId), "-o", "command="]);
  return listing.stdout.toString().includes(commandMarker);
}

test("a test server stops when the process that started it is killed", async () => {
  // Setup: a child process starts a server, prints its process number, then stays alive.
  const starterScript = `
    // import { killWhenParentExits } from "./tests/kill-when-parent-exits.ts";
    // const server = Bun.spawn(["bun", "server.js", "--port", "0"], { stdout: "ignore" });
    // killWhenParentExits(server.pid);
    // import { startTestServer } from "./tests/start-test-server.js";
    import { startTestServer } from "./tests/start-test-server.ts";
    const server = startTestServer({});
    console.log(server.pid);
  `;
  const starter = Bun.spawn(["bun", "-e", starterScript], { stdout: "pipe" });
  const serverId = Number(new TextDecoder().decode((await starter.stdout.getReader().read()).value));
  // Cleanup: a failed run must not leave the server that this test started.
  onTestFinished(() => {
    // if (isRunning(serverId, "server.js --port 0"))
    if (isRunning(serverId, "server.ts --port 0"))
      process.kill(serverId, "SIGKILL");
  });
  // Check: the server runs before the starter dies.
  // expect(isRunning(serverId, "server.js --port 0")).toBe(true);
  expect(isRunning(serverId, "server.ts --port 0")).toBe(true);
  // Action: kill the starter so that it cannot run any cleanup code.
  starter.kill("SIGKILL");
  // Check: the server stops within a few seconds.
  const deadline = Date.now() + 4000;
  // while (isRunning(serverId, "server.js --port 0")) {
  while (isRunning(serverId, "server.ts --port 0")) {
    expect(Date.now()).toBeLessThan(deadline);
    await Bun.sleep(100);
  }
}, 10000);
*/
