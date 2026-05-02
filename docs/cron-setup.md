# Cron Setup

Use the sample crontab in [ops/cron/personal-tech-research-engine.crontab](/Users/a1234/Workspace/personal-tech-research-engine/ops/cron/personal-tech-research-engine.crontab:1).

Install it with:

```bash
crontab /Users/a1234/Workspace/personal-tech-research-engine/ops/cron/personal-tech-research-engine.crontab
```

Check the installed entries with:

```bash
crontab -l
```

The current sample runs every day at `08:00` and writes logs to:

```text
/tmp/personal-tech-research-engine-rss.log
```

This sample uses the absolute Node.js path from your current `nvm` install so `cron` does not fail with `command not found: node`.

If you want a different interval, edit the first field in the crontab entry before installing it.
