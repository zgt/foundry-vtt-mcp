# Worktree Testing Workflow

This is the reliable workflow for testing a `foundry-vtt-mcp` feature worktree against a real Foundry VTT world.

## Why this matters

Testing a feature worktree requires **both** of these to come from the same worktree:

- the MCP backend in `packages/mcp-server`
- the Foundry module in `packages/foundry-module`

Swapping only the server is not enough. If Foundry is still running the module from another checkout, new queries may appear to connect but fail at runtime because the browser-side handler is missing or outdated.

## Recommended workflow

### 1. Pick the worktree

```bash
WT=/path/to/foundry-vtt-mcp-worktree
```

Example:

```bash
WT=~/coding/foundry-vtt-mcp-wt-actor-inventory
```

### 2. Build the full release output

```bash
cd "$WT"
pnpm build:release
```

This produces:

- `packages/mcp-server/dist/index.js`
- `packages/mcp-server/dist/backend.bundle.cjs`
- `packages/foundry-module/dist/main.js`

### 3. Install the matching Foundry module from that worktree

Set your Foundry data dir:

```bash
FOUNDRY_DATA=/path/to/FoundryVTT/Data
```

Module target must remain exactly:

```bash
$FOUNDRY_DATA/modules/foundry-mcp-bridge
```

#### Recommended: copy the module

```bash
mkdir -p "$FOUNDRY_DATA/module-backups"
mv "$FOUNDRY_DATA/modules/foundry-mcp-bridge" \
  "$FOUNDRY_DATA/module-backups/foundry-mcp-bridge.$(date +%Y%m%d-%H%M%S)" 2>/dev/null || true

mkdir -p "$FOUNDRY_DATA/modules/foundry-mcp-bridge"
rsync -a --delete \
  "$WT/packages/foundry-module/" \
  "$FOUNDRY_DATA/modules/foundry-mcp-bridge/"
```

#### Do not leave backups inside `Data/modules`

Foundry scans every directory in `Data/modules`. If you leave a backup there with a copied `module.json`, Foundry may show:

- `Invalid module "foundry-mcp-bridge" detected in directory ...`

Move backups outside `Data/modules`.

#### Symlink note

A symlink is only safe if the Foundry process can traverse the full target path. On systems where the developer home directory is `700` (for example `/home/<user>`), the `foundry` user often cannot read a symlink target under that home directory. In that case, use `rsync`, not `ln -s`.

### 4. Start the matching backend from the same worktree

For a long-lived local test backend, run:

```bash
cd "$WT/packages/mcp-server"
node dist/backend.bundle.cjs
```

Expected ports:

- `127.0.0.1:31414` for the control socket
- `0.0.0.0:31416` for the WebRTC sidecar when enabled

#### Important

`node dist/index.js` is the MCP stdio wrapper. If you run it directly without an MCP client attached, it may start and then exit immediately. That is normal.

Use `backend.bundle.cjs` when you want a persistent backend for manual/local testing.

### 5. Reload Foundry and enable the module

- refresh the Foundry setup page or reload the world
- ensure `Foundry MCP Bridge` is enabled
- confirm it connects to the backend

### 6. Run tests against the live world

Preferred tool: `mcporter`

Examples:

```bash
mcporter call foundry-mcp.list-characters --output json
mcporter call foundry-mcp.get-character identifier=chumba --output json
```

For complex JSON args, pass a full JSON payload:

```bash
mcporter call foundry-mcp.actor:add-item \
  --args '{
    "actorId": "chumba",
    "source": {
      "compendiumId": "dnd5e.items",
      "itemId": "10ZP2Bu3vnCuYMIB"
    },
    "quantity": 1
  }' \
  --output json
```

## Known-good actor inventory checks

These were verified live against the actor-inventory worktree:

- `actor:add-item` with custom `itemData`
- `actor:add-item` from compendium (`dnd5e.items` Longsword)
- `actor:remove-item`
- `get-character`
- `search-character-items`
- `get-character-entity`

## Test sequencing

Run write tests and readback checks **sequentially**, not in parallel.

A parallel test can race itself and create fake read-consistency failures, for example:

- read happens before the add finishes
- search happens before the delete finishes

Reliable pattern:

1. perform mutation
2. wait for success response
3. run readback checks
4. perform cleanup
5. run post-cleanup readback checks

## Switching to another worktree

Repeat the same sequence:

1. stop the current backend
2. build the next worktree
3. `rsync` that worktree's Foundry module into `modules/foundry-mcp-bridge`
4. start that worktree's backend
5. reload Foundry
6. rerun live tests

## Summary

If a worktree test behaves strangely, check these first:

- Is Foundry loading the matching worktree module?
- Is the backend running from the same worktree?
- Is the module folder still named `foundry-mcp-bridge`?
- Did a backup folder with `module.json` get left inside `Data/modules`?
- Are you using a copy instead of an unreadable symlink?
- Are your write/read assertions running sequentially?
