// Empty-turn retry integration: the real index.js, a fake host, short timers.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = "/tmp/relay-empty-retry-integration";
rmSync(ROOT, { recursive: true, force: true });
mkdirSync(join(ROOT, "node_modules", "@opencode", "plugin"), { recursive: true });
writeFileSync(
  join(ROOT, "node_modules", "@opencode", "plugin", "package.json"),
  JSON.stringify({ name: "@opencode/plugin", type: "module", exports: { ".": "./index.js" } })
);
writeFileSync(join(ROOT, "node_modules", "@opencode", "plugin", "index.js"), "export const Plugin = { define: (spec) => spec };\n");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
let failed = 0;
function check(name, ok, detail) {
  if (ok) { passed++; console.log(`  PASS  ${name}`); }
  else { failed++; console.log(`  FAIL  ${name}${detail ? `\n         ${detail}` : ""}`); }
}

function makeHost(initialMessages) {
  const prompts = [];
  const queue = [];
  let wake = null;
  let stopped = false;
  let messages = initialMessages;
  const push = (event) => {
    queue.push(event);
    if (wake) { const w = wake; wake = null; w(); }
  };
  const stop = () => { stopped = true; if (wake) { const w = wake; wake = null; w(); } };
  async function* stream() {
    while (!stopped) {
      if (!queue.length) await new Promise((resolve) => { wake = resolve; });
      const event = queue.shift();
      if (event) yield event;
    }
  }
  return {
    ctx: {
      session: {
        hook: async () => {},
        context: async () => messages,
        prompt: async ({ sessionID, text }) => { prompts.push({ sessionID, text }); },
      },
      event: { subscribe: () => stream() },
    },
    prompts,
    push,
    stop,
    setMessages(next) { messages = next; },
  };
}

async function arm(tag, knobs) {
  const home = join(ROOT, `${tag}-home`);
  mkdirSync(home, { recursive: true });
  process.env.MODEL_RELAY_HOME = home;
  for (const [key, value] of Object.entries(knobs)) process.env[key] = String(value);
  const host = makeHost([
    { type: "user", text: "/relay on ses_PARTNER -1 hello" },
    { type: "assistant", content: [{ type: "text", text: "Acknowledged." }] },
  ]);
  const mod = await import(pathToFileURL("/Users/dmitri.arkhipov/opencode-plugin-relay/index.js").href + `?retry=${tag}`);
  await mod.default.setup(host.ctx);
  host.push({ type: "session.step.ended", data: { sessionID: "ses_TESTER" } });
  await sleep(3300);
  return { home, host };
}

function events(home) {
  return readFileSync(join(home, "relay-status.jsonl"), "utf8").trim().split("\n").filter(Boolean).map((line) => JSON.parse(line));
}

const emptyTurn = [
  { type: "user", text: "work" },
  { type: "assistant", content: [] },
];
function proseTurn(text) {
  return [
    { type: "user", text: "work" },
    { type: "assistant", content: [{ type: "text", text }] },
  ];
}

// Late prose must be retried; a later empty turn starts the watchdog from zero.
{
  const { home, host } = await arm("late-prose", {
    MODEL_RELAY_EMPTY_RETRY_BASE_MS: 200,
    MODEL_RELAY_EMPTY_RETRY_MAX_MS: 400,
    MODEL_RELAY_EMPTY_MAX_ATTEMPTS: 6,
  });
  host.setMessages(emptyTurn);
  host.push({ type: "session.step.ended", data: { sessionID: "ses_PARTNER" } });
  await sleep(2600);
  host.setMessages(proseTurn("Late prose after the empty turn."));
  await sleep(500);
  const log = events(home);
  check(
    "late prose after an empty turn is forwarded",
    log.some((row) => row.event === "forwarded" && row.detail.startsWith("ses_PARTNER -> ses_TESTER #1")),
    JSON.stringify(log)
  );
  host.setMessages(emptyTurn);
  host.push({ type: "session.step.ended", data: { sessionID: "ses_TESTER" } });
  await sleep(2600);
  const after = events(home);
  check(
    "a successful forward resets the empty-turn watchdog",
    after.some((row) => row.event === "debug" && row.detail.includes("attempt 1/6")),
    JSON.stringify(after)
  );
  host.stop();
}

// The delay is capped, and a stall that never produces prose disarms instead of waiting forever.
{
  const { home, host } = await arm("stall-timeout", {
    MODEL_RELAY_EMPTY_RETRY_BASE_MS: 10,
    MODEL_RELAY_EMPTY_RETRY_MAX_MS: 20,
    MODEL_RELAY_EMPTY_MAX_ATTEMPTS: 4,
  });
  host.setMessages(emptyTurn);
  host.push({ type: "session.step.ended", data: { sessionID: "ses_PARTNER" } });
  await sleep(2720);
  const log = events(home);
  const delays = log.filter((row) => row.event === "debug" && row.detail.includes("next=")).map((row) => row.detail.match(/next=(\d+)ms/)?.[1]);
  check("empty retry delays are exponential and capped", JSON.stringify(delays) === JSON.stringify(["10", "20", "20"]), JSON.stringify(delays));
  check(
    "a bounded stall disarms with stall-timeout",
    log.some((row) => row.event === "dropped" && row.detail.includes("stall-timeout")),
    JSON.stringify(log)
  );
  const state = JSON.parse(readFileSync(join(home, "relay-state.json"), "utf8"));
  check("the timed-out relay is removed from durable state", Object.keys(state).length === 0, JSON.stringify(state));
  host.stop();
}

console.log(`\n${passed} passed, ${failed} failed`);
rmSync(ROOT, { recursive: true, force: true });
process.exit(failed === 0 ? 0 : 1);
