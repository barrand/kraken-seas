# Contributing to Kraken Seas with a local LLM

These steps are for Windows. Run the commands in PowerShell.

## 1. Install the tools

You need [Git](https://git-scm.com), [Node.js](https://nodejs.org) 18 or newer, [Ollama](https://ollama.com/download) and a free GitHub account.

```powershell
winget install Git.Git
```
```powershell
winget install OpenJS.NodeJS.LTS
```
```powershell
winget install Ollama.Ollama
```

Close and reopen PowerShell. Then install OpenCode, the coding agent that lets the model read files, edit them and run tests:

```powershell
npm install -g opencode-ai
```

If PowerShell says running scripts is disabled, type `npm.cmd` instead of `npm`.

`opencode-ai` is the package Ollama's setup guide uses. OpenCode also publishes a newer 2.x as `@opencode/cli`; stick with the one above unless you want to troubleshoot.

## 2. Get the code

Fork https://github.com/barrand/kraken-seas on GitHub (the **Fork** button), then clone your fork. Replace `YOUR-NAME` with your GitHub username.

```powershell
git clone https://github.com/YOUR-NAME/kraken-seas.git
```
```powershell
cd kraken-seas
```
```powershell
git remote add upstream https://github.com/barrand/kraken-seas.git
```

Check that everything works before you change anything. There is nothing to `npm install`; the game has no dependencies.

```powershell
npm test
```
```powershell
npm start
```

Open http://localhost:8080 to play. Press Ctrl+C to stop the server.

## 3. Set up the model

First find your graphics memory (VRAM): Task Manager, **Performance**, **GPU**, "Dedicated GPU memory". Pick a model to match. These are starting points from the model sizes, not something we have tested on this game.

| VRAM | Model | Download | What to expect |
|---|---|---|---|
| 24 GB or more | `qwen3.8:27b` | about 19 GB | The best choice here |
| 16 GB | `gpt-oss:20b` | about 14 GB | Usable; may spill into system RAM and slow down |
| 8 to 12 GB | `qwen3.5:9b` | about 7 GB | Small, clearly described changes only |
| No dedicated GPU | none | | Likely too slow to be worth it |

```powershell
ollama pull qwen3.8:27b
```

**Raise the context length. This matters most.** On cards under 24 GB, Ollama defaults to 4k tokens, too little for a coding agent: it forgets the files and instructions. Open the Ollama app, go to **Settings**, and move the context length slider to **64k**.

Then, inside the `kraken-seas` folder:

```powershell
ollama launch opencode
```

Pick your model from the list. Choose a local one, not one ending in `cloud`.

While it is answering, run this in a second PowerShell window:

```powershell
ollama ps
```

`CONTEXT` should show about 64000. `PROCESSOR` should show `100% GPU`; a CPU share means it will be slow, so use a smaller model.

## 4. Make a change

Start a branch from the latest code, one branch per change:

```powershell
git fetch upstream
```
```powershell
git switch -c my-change upstream/main
```

Working with the model:

- **Ask for one small thing at a time.** "Make the Harpoon's second projectile appear at rank 4" works. "Make the game more fun" does not.
- **Name the file** if you know it (see the map below).
- **Plan first.** Press Tab in OpenCode to switch to its Plan mode, read the plan, then switch back to build.
- **Start a new session for each task** so old conversation does not fill the context.
- **Read the diff** (`git diff`) before you keep it. Small models sometimes delete or rewrite code you did not ask about.
- The code has very long lines, which small models often fail to edit. If edits keep failing, ask it to replace one whole function, or try a bigger model. `git restore <file>` undoes a bad edit.

| File | What is in it |
|---|---|
| `sim.js` | Game rules: movement, damage, spawning, upgrades, the Kraken |
| `render.js` | Sprites and drawing |
| `game.js` | Controls, menus, sound |
| `index.html` | Page layout and styles |
| `net.js`, `coop.js`, `room.cjs`, `server.cjs` | Wi-Fi co-op |

## 5. Check it and send it

```powershell
npm test
```

If you touched co-op, also run `npm run test:coop`. If you changed difficulty or weapons, run `npm run balance:quick`. Then play it with `npm start`; passing tests do not show that it looks or feels right.

Do not commit `Kraken Seas.html`. It is generated from the other files and will cause merge conflicts. If you ran `npm run build`, undo that file:

```powershell
git restore "Kraken Seas.html"
```

```powershell
git add -A
```
```powershell
git status
```

Check that the list holds only files you meant to change. Then:

```powershell
git commit -m "Describe what you changed"
```
```powershell
git push -u origin my-change
```

On GitHub, open a pull request from your branch into `barrand/kraken-seas`, branch `main`. Say what you changed, how you tested it and which model you used.
