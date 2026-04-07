#!/usr/bin/env bash
# Build all Foundry MCP worktrees using pnpm
# Usage: ./build-all-worktrees.sh

set -euo pipefail

ROOT="${HOME}/coding"

echo "=== Foundry MCP Worktree Build Script ==="
echo "Root: $ROOT"
echo ""

if ! command -v pnpm >/dev/null 2>&1; then
  echo "ERROR: pnpm not found. Run: corepack enable && pnpm --version"
  exit 1
fi

mapfile -t worktrees < <(find "$ROOT" -maxdepth 1 -type d -name 'foundry-vtt-mcp-wt-*' | sort)

if [ "${#worktrees[@]}" -eq 0 ]; then
  echo "No worktrees found in $ROOT"
  exit 1
fi

count=0
success=0
fail=0

for wt in "${worktrees[@]}"; do
  count=$((count + 1))
  name="$(basename "$wt")"

  echo ">>> [$count/${#worktrees[@]}] Building $name"
  cd "$wt"

  echo "  [1/2] pnpm install..."
  pnpm install

  echo "  [2/2] pnpm build:release..."
  if pnpm build:release; then
    echo "  ✓ $name built successfully"
    success=$((success + 1))
  else
    echo "  ✗ $name failed to build"
    fail=$((fail + 1))
  fi

  echo ""
done

echo "=== Summary ==="
echo "Total worktrees processed: $count"
echo "Successful: $success"
echo "Failed: $fail"

if [ "$fail" -gt 0 ]; then
  exit 1
fi

echo "All worktrees built!"