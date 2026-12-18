# Desktop builds

The game ships as an Electron app: a Windows portable `.exe` (x64) and a macOS universal `.dmg`.
Both are unsigned. There is no CI; builds are made by hand.

- `electron/main.mjs`: the Electron shell. It serves `dist/christmas-gift/browser/` from `app://game/`,
  opens external links (the reward link) in the default browser and blocks any other navigation.
- `electron-builder.yml`: packaging config. Output goes to `release/` (git-ignored).
- `build/`: app icons. `scripts/make-icons.sh` regenerates `icon.png` and `icon.ico` from the SVGs.

## Build

| Target                 | Command                   | Where to run                                | Output                                 |
| ---------------------- | ------------------------- | ------------------------------------------- | -------------------------------------- |
| Local smoke test       | `npm run desktop`         | any OS with a display                       | opens a window, no file                |
| Windows portable (x64) | `npm run dist:win`        | Windows, or Linux/macOS with Wine           | `release/Stedry-den-<version>-win.exe` |
| Windows, via Docker    | `npm run dist:win:docker` | any host that runs `linux/amd64` containers | `release/Stedry-den-<version>-win.exe` |
| macOS universal (dmg)  | `npm run dist:mac`        | a Mac (Apple Silicon or Intel)              | `release/Stedry-den-<version>-mac.dmg` |

Every `dist:*` script runs `ng build` first.

`dist:win:docker` runs `scripts/build-win.sh`, which uses `electronuserland/builder:wine` (Node 24).
`node_modules` lives in the Docker volume `stedryden-node-modules`, so the host's own `node_modules`
is untouched; Electron and electron-builder downloads are cached in two more volumes. On an arm64
Linux host, Docker needs qemu binfmt for amd64, and the kernel must use 4 KiB pages (a 16 KiB-page
kernel cannot run x86-64 binaries under qemu-user).

The version in the file name comes from `version` in `package.json`.

## Pre-release checklist

1. `src/app/shared/config.ts`: `DEV_STUBS = false` and `REWARD_URL` is the real website.
2. `npm run build` and `npm test -- --watch=false` are green.
3. `npm run desktop`: play through to the letter, click the reward link (it must open in the
   browser, not in the game window), close and reopen (progress is kept).
4. Build the `.exe` and the `.dmg` and start each once on a real machine.

## First run for the recipient (Czech)

The builds are not signed, so the system warns on the first start.

**Windows:** Spusť soubor `Stedry-den-….exe`. Když se objeví modré okno „Systém Windows ochránil
váš počítač“, klikni na **Další informace** a pak na **Přesto spustit**.

**macOS:** Otevři soubor `.dmg` a přetáhni **Štědrý den** do složky **Aplikace**. Spusť ji. Když
macOS napíše, že aplikaci nelze otevřít, zavři hlášku, otevři **Nastavení → Soukromí a
zabezpečení**, sjeď dolů a klikni na **Přesto otevřít** (macOS 15 a novější).

Na starším macOS stačí poprvé kliknout na aplikaci pravým tlačítkem myši → **Otevřít** → **Otevřít**.

## Where saves live

Progress is kept in the app's `localStorage` under Electron's `userData` folder, named after
`productName` in `package.json`:

- Windows: `%APPDATA%\Štědrý den\`
- macOS: `~/Library/Application Support/Štědrý den/`
- Linux (`npm run desktop` only): `~/.config/Štědrý den/`

`npm run desktop` uses the same folder, so a local test run shares saves with an installed copy on
the same machine. Use the in-game restart to start over.

Deleting that folder resets the game. Replacing the `.exe` or the app with a newer build keeps it.
