// What the machine may set for the test runs, read in one place by `vitest.config.ts` and
// `playwright.config.ts`. Documented in docs/source-development.md.

type Environment = Readonly<Record<string, string | undefined>>;

const host = "127.0.0.1";
const defaultPlaywrightPort = 4174;

/** The first variable of `names` that is set wins; without one the tests use one worker. */
export function readWorkerCount(env: Environment, ...names: readonly string[]) {
  const name = names.find((candidate) => env[candidate]);
  return name ? readInteger(env, name, 1, Number.MAX_SAFE_INTEGER) : 1;
}

/** Where the browser tests start the example workbench. */
export function readPlaywrightServer(env: Environment) {
  const name = "GRAPH_EDITOR_PLAYWRIGHT_PORT";
  const port = env[name] ? readInteger(env, name, 1, 65_535) : defaultPlaywrightPort;
  return { host, port, url: `http://${host}:${port}` };
}

function readInteger(env: Environment, name: string, minimum: number, maximum: number) {
  const value = env[name] ?? "";
  const parsed = /^\d+$/u.test(value) ? Number(value) : Number.NaN;
  if (!(parsed >= minimum && parsed <= maximum)) {
    const range =
      maximum === Number.MAX_SAFE_INTEGER ? `${minimum} or more` : `${minimum}–${maximum}`;
    throw new Error(`${name} must be a whole number, ${range}; it is "${value}".`);
  }
  return parsed;
}
