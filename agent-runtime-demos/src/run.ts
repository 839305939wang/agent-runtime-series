import "dotenv/config";
import { runGuideDemo } from "./chapters/guide.js";
import { runChapter00Demo } from "./chapters/00-target.js";
import { runChapter01Demo } from "./chapters/01-concepts.js";
import { runChapter02Demo } from "./chapters/02-project-init.js";
import { runChapter03Demo } from "./chapters/03-model-provider.js";
import { runChapter04Demo } from "./chapters/04-tools.js";
import { runChapter05Demo } from "./chapters/05-agent-loop.js";
import { runChapter06Demo } from "./chapters/06-tool-safety.js";
import { runChapter07Demo } from "./chapters/07-skills.js";
import { runChapter08Demo } from "./chapters/08-mcp.js";
import { runChapter09Demo } from "./chapters/09-memory.js";
import { runChapter10Demo } from "./chapters/10-approval.js";
import { runChapter11Demo } from "./chapters/11-trace.js";
import { runChapter12Demo } from "./chapters/12-cli.js";
import { runChapter13Demo } from "./chapters/13-chat.js";
import { runChapter14Demo } from "./chapters/14-error-recovery.js";
import { runChapter15Demo } from "./chapters/15-testing.js";
import { runChapter16Demo } from "./chapters/16-acceptance.js";
import { runChapter17Demo } from "./chapters/17-next-steps.js";
import { runSummaryDemo } from "./chapters/99-summary.js";

const demoEntries: Array<[string, () => Promise<void>]> = [
  ["guide", runGuideDemo],
  ["00", runChapter00Demo],
  ["01", runChapter01Demo],
  ["02", runChapter02Demo],
  ["03", runChapter03Demo],
  ["04", runChapter04Demo],
  ["05", runChapter05Demo],
  ["06", runChapter06Demo],
  ["07", runChapter07Demo],
  ["08", runChapter08Demo],
  ["09", runChapter09Demo],
  ["10", runChapter10Demo],
  ["11", runChapter11Demo],
  ["12", runChapter12Demo],
  ["13", runChapter13Demo],
  ["14", runChapter14Demo],
  ["15", runChapter15Demo],
  ["16", runChapter16Demo],
  ["17", runChapter17Demo],
  ["99", runSummaryDemo]
];

const demos = new Map(demoEntries);

const target = process.argv[2] ?? "guide";

if (target === "all") {
  for (const [, demo] of demoEntries) {
    await demo();
  }
} else {
  const demo = demos.get(target);
  if (!demo) {
    console.error(`Unknown demo: ${target}`);
    console.error(`Available demos: ${demoEntries.map(([key]) => key).join(", ")}, all`);
    process.exit(1);
  }

  await demo();
}
