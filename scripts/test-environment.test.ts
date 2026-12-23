import assert from "node:assert/strict";
import test from "node:test";

import { readPlaywrightServer, readWorkerCount } from "./test-environment.js";

test("an unset or empty environment uses the defaults", () => {
  assert.equal(readWorkerCount({}, "SPECIFIC", "GENERAL"), 1);
  assert.equal(readWorkerCount({ SPECIFIC: "" }, "SPECIFIC"), 1);
  assert.equal(readPlaywrightServer({}).url, "http://127.0.0.1:4174");
});

test("the first worker variable that is set wins", () => {
  assert.equal(readWorkerCount({ SPECIFIC: "3", GENERAL: "2" }, "SPECIFIC", "GENERAL"), 3);
  assert.equal(readWorkerCount({ GENERAL: "2" }, "SPECIFIC", "GENERAL"), 2);
});

test("the port variable moves the test server", () => {
  const server = readPlaywrightServer({ GRAPH_EDITOR_PLAYWRIGHT_PORT: "4300" });
  assert.deepEqual(server, { host: "127.0.0.1", port: 4300, url: "http://127.0.0.1:4300" });
});

test("a bad value is an error that names the variable", () => {
  for (const value of ["0", "-1", "2.5", "2x", "two"]) {
    assert.throws(() => readWorkerCount({ SPECIFIC: value }, "SPECIFIC"), /SPECIFIC must be/u);
  }
  assert.throws(
    () => readPlaywrightServer({ GRAPH_EDITOR_PLAYWRIGHT_PORT: "70000" }),
    /GRAPH_EDITOR_PLAYWRIGHT_PORT must be a whole number, 1–65535; it is "70000"/u,
  );
});
