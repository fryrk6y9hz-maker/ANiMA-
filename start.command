#!/bin/zsh
cd "$(dirname "$0")"
export PATH="/Users/nagairaimu/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH"
/Users/nagairaimu/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm start
