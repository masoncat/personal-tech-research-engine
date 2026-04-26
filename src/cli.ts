import { resolveRuntimePaths } from './config.js';
import { collectOnly, ingestStored, loadRssXmlFile, runOnce, scoreStored, syncStored } from './pipeline/runOnce.js';
import type { CollectInput } from './connectors/types.js';

function parseOptions(args: string[]): Record<string, string> {
  const options: Record<string, string> = {};
  for (let index = 0; index < args.length; index += 1) {
    const token = args[index];
    if (!token.startsWith('--')) {
      continue;
    }
    const next = args[index + 1];
    options[token.slice(2)] = next && !next.startsWith('--') ? next : 'true';
  }
  return options;
}

function buildInput(command: string, options: Record<string, string>): CollectInput {
  const kind = options.kind as CollectInput['kind'] | undefined;
  if (!kind) {
    throw new Error(`${command} requires --kind`);
  }
  return {
    kind,
    url: options.url,
    path: options.path,
    feedUrl: options['feed-url'],
    xml: options['xml-path']
  };
}

export async function runCli(argv: string[]): Promise<number> {
  const [command, ...rest] = argv;
  const options = parseOptions(rest);
  const runtime = resolveRuntimePaths({
    stateRoot: options['state-root'],
    vaultRoot: options.vault
  });

  try {
    switch (command) {
      case 'collect': {
        const input = buildInput(command, options);
        if (input.kind === 'rss' && input.xml) {
          input.xml = await loadRssXmlFile(input.xml);
        }
        const count = await collectOnly(input, runtime.stateRoot);
        console.log(`Collected ${count} raw record(s).`);
        return 0;
      }
      case 'ingest': {
        const count = await ingestStored(runtime.stateRoot);
        console.log(`Ingested ${count} material(s).`);
        return 0;
      }
      case 'score': {
        const count = await scoreStored(runtime.stateRoot);
        console.log(`Scored ${count} material(s).`);
        return 0;
      }
      case 'sync': {
        const count = await syncStored(runtime.stateRoot, runtime.vaultRoot);
        console.log(`Synced ${count} material(s).`);
        return 0;
      }
      case 'run-once': {
        const input = buildInput(command, options);
        if (input.kind === 'rss' && input.xml) {
          input.xml = await loadRssXmlFile(input.xml);
        }
        const result = await runOnce({
          input,
          runtime
        });
        console.log(JSON.stringify(result));
        return 0;
      }
      default:
        console.error('Supported commands: collect, ingest, score, sync, run-once');
        return 1;
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const exitCode = await runCli(process.argv.slice(2));
  process.exitCode = exitCode;
}
