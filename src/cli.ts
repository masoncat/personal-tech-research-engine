import { readFile } from 'node:fs/promises';
import { mergeRuntimePaths, resolveRuntimePaths } from './config.js';
import { collectConfiguredFeeds, collectOnly, ingestStored, loadRssXmlFile, runConfiguredRssFeeds, runOnce, scoreStored, syncStored } from './pipeline/runOnce.js';
import type { CollectInput } from './connectors/types.js';
import type { ImpactCard } from './domain.js';
import { importFeedsIntoProjectConfig, loadProjectConfig } from './projectConfig.js';
import { parseOpmlFeeds } from './opml.js';
import { createStore } from './state/store.js';
import { buildImpactCard } from './impact/buildImpactCard.js';
import { renderImpactCard } from './impact/renderImpactCard.js';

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
  const subcommand = rest[0] && !rest[0].startsWith('--') ? rest[0] : undefined;
  const options = parseOptions(rest);

  try {
    const projectConfig = options.config ? await loadProjectConfig(options.config) : undefined;
    const runtime = projectConfig
      ? mergeRuntimePaths(
          {
            stateRoot: projectConfig.stateRoot,
            vaultRoot: projectConfig.vaultRoot
          },
          {
            stateRoot: options['state-root'],
            vaultRoot: options.vault
          }
        )
      : resolveRuntimePaths({
          stateRoot: options['state-root'],
          vaultRoot: options.vault
        });

    switch (command) {
      case 'collect-rss': {
        if (!projectConfig) {
          console.error('collect-rss requires --config');
          return 1;
        }
        const count = await collectConfiguredFeeds(projectConfig.rssFeeds, runtime.stateRoot);
        console.log(`Collected ${count} raw RSS record(s).`);
        return 0;
      }
      case 'sources': {
        if (subcommand === 'list') {
          if (!projectConfig) {
            console.error('sources list requires --config');
            return 1;
          }
          for (const feed of projectConfig.rssFeeds) {
            console.log(feed.url);
          }
          return 0;
        }
        if (subcommand === 'import-opml') {
          if (!options.config) {
            console.error('sources import-opml requires --config');
            return 1;
          }
          if (!options.path) {
            console.error('sources import-opml requires --path');
            return 1;
          }
          const opml = await readFile(options.path, 'utf8');
          const feeds = parseOpmlFeeds(opml);
          const result = await importFeedsIntoProjectConfig(options.config, feeds);
          console.log(JSON.stringify(result));
          return 0;
        }
        console.error('Supported sources commands: sources list, sources import-opml');
        return 1;
      }
      case 'collect': {
        if (options['from-config'] === 'true') {
          if (!projectConfig) {
            throw new Error('collect --from-config requires --config');
          }
          const count = await collectConfiguredFeeds(projectConfig.rssFeeds, runtime.stateRoot);
          console.log(`Collected ${count} raw record(s).`);
          return 0;
        }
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
        if (options['from-config'] === 'true') {
          if (!projectConfig) {
            throw new Error('run-once --from-config requires --config');
          }
          const input = buildInput(command, options);
          if (input.kind !== 'rss') {
            throw new Error('run-once --from-config only supports --kind rss');
          }
          const result = await runConfiguredRssFeeds(projectConfig.rssFeeds, runtime);
          console.log(JSON.stringify(result));
          return 0;
        }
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
      case 'impact-cards': {
        const store = createStore(runtime.stateRoot);
        await store.ensureReady();

        if (subcommand === 'list') {
          const status = options.status === 'approved' ? 'approved' : 'pending';
          const cards = await store.listImpactCards(status);
          for (const card of cards) {
            console.log(renderImpactCard(card));
          }
          return 0;
        }

        if (subcommand === 'generate') {
          const materials = await store.listMaterials();
          const evaluations = await store.listEvaluations();
          const evaluationMap = new Map(evaluations.map((entry) => [entry.materialId, entry]));

          let generated = 0;
          for (const material of materials) {
            const evaluation = evaluationMap.get(material.id);
            if (!evaluation) {
              continue;
            }

            const card = await buildImpactCard({ material, evaluation });
            if (card.changedWorkflowAction.length === 0) {
              continue;
            }
            if (await store.findImpactCard(card.id)) {
              continue;
            }

            await store.writeImpactCard(card);
            generated += 1;
          }

          console.log(`Generated ${generated} impact card(s).`);
          return 0;
        }

        if (subcommand === 'review') {
          if (!options.id || !options.decision) {
            console.error('impact-cards review requires --id and --decision');
            return 1;
          }

          if (!['approve', 'watch', 'reject'].includes(options.decision)) {
            console.error('impact-cards review supports --decision approve, watch, or reject');
            return 1;
          }

          const current = await store.readImpactCard('pending', options.id);
          if (!current || current.editorStatus !== 'pending') {
            console.error(`Pending impact card not found: ${options.id}`);
            return 1;
          }

          const editorStatus: ImpactCard['editorStatus'] =
            options.decision === 'approve'
              ? 'approved'
              : options.decision === 'watch'
                ? 'watch'
                : 'rejected';
          const actionability: ImpactCard['actionability'] =
            options.decision === 'watch'
              ? 'watch'
              : options.decision === 'reject'
                ? 'ignore'
                : current.actionability;
          const updated: ImpactCard = {
            ...current,
            editorStatus,
            actionability,
            editorNote: options.note ?? current.editorNote,
          };
          await store.writeImpactCard(updated);
          console.log(renderImpactCard(updated));
          return 0;
        }

        console.error('Supported impact-cards commands: impact-cards generate, impact-cards list, impact-cards review');
        return 1;
      }
      default:
        console.error('Supported commands: collect-rss, collect, ingest, score, sync, run-once, sources, impact-cards');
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
