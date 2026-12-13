# Orca Pet 🫍

An orca and three bunnies that live on your Windows desktop. They swim and hop about on a see-through
overlay that lets your clicks pass, do tricks, show your Spotify music and can chat with you through a
free AI that runs on your own computer.

> **Based on [Orca Desktop Pet](https://github.com/unihemisphericorca/orca-desktop-pet) by [Rachel](https://github.com/unihemisphericorca).**
> The orca, her models, tricks and personality are Rachel's work. This copy has been changed: it runs on
> Windows, uses Ollama for the chat, and adds bunnies and more. See [CREDITS.md](CREDITS.md).

![The realistic orca model](docs/screenshot.png)

![The three bunnies](docs/bunnies.png)

## Start in one minute (Windows)

1. Download **`OrcaPet.exe`** from [Releases](../../releases/latest).
2. Put it in a folder of its own. It keeps its settings next to itself.
3. Double-click it. The first start takes a little longer.
4. Windows may say it protected your PC, because the app is not signed: **More info**, then **Run anyway**.

An orca appears, and a small orca icon sits by the clock. Right-click either one for the menu.
To close her: **Quit Orca** in the menu.

That is all you need for the pets. Chat, voice and Spotify are extras, below.

## Run it from the code instead

1. Install **Node.js 22.12 or newer** from <https://nodejs.org> (LTS).
2. On this page press **Code**, then **Download ZIP**, and unzip it.
3. Open the folder, click the address bar, type `powershell` and press Enter.
4. Install the parts it needs (about 500 MB, into this folder only):
   ```powershell
   npm.cmd install
   ```
5. Start it:
   ```powershell
   npm.cmd start
   ```

After the first time you can right-click `toggle-orca.ps1` and choose **Run with PowerShell**. It starts
the orca, and closes her if you run it again.

To make your own `OrcaPet.exe` in the `dist` folder: `npm.cmd run dist:win`.

## Chat (optional, free)

The chat runs on your computer with [Ollama](https://ollama.com). There is no account and no key.

1. Install Ollama from <https://ollama.com/download>.
2. Download a brain. This is a 5.2 GB download:
   ```powershell
   ollama pull qwen3:8b
   ```
3. Quit the orca and start her again.
4. Press **Ctrl + Alt + T** and type.

| Menu, Brain | Model | Download |
| --- | --- | --- |
| Fast (8b), the one it starts with | `qwen3:8b` | 5.2 GB |
| Smart (30b) | `qwen3:30b-a3b-instruct-2507-q4_K_M` | 18.6 GB, needs a lot of memory |
| Off | none | Frees the memory |

The brain is loaded when the orca starts and uses several GB of memory, so choose **Off** if you don't chat.
The first answer can be slow while it loads. Each bunny has its own personality: Snow, Cocoa and Ash.

You can also ask for things in your own words: "play some music", "come here", "dance", "go to sleep".

## Voice (optional, free)

She can read her answers aloud and listen to you. It all runs on your computer and no sound is saved.

1. Follow the first four steps of **Run it from the code instead**.
2. In that folder:
   ```powershell
   npm.cmd run voice:install
   ```
   It lists the files (about 140 MB), asks first, and checks each one.
3. Start the orca again. The voice works in `OrcaPet.exe` too.
4. Press **Ctrl + Alt + V** once and talk. Say "bye", or press it again, to stop.

The installer brings the KittenTTS voices. The menu also lists Kokoro and Pocket TTS; those stay grey
unless you add their files yourself.

## Skins

Menu, **Skins…** opens a window with everyone.

- Click one to switch. Press **+** to bring out another at the same time (three at most), **−** to put it away.
- Drag a skin to change the order.

| Skin | Look |
| --- | --- |
| Realistic | Photo-style orca with softly glowing cyan seams |
| Skeleton | Cyber skeleton |
| Hologram | Translucent cyan and violet with scanlines |
| ASCII code | Drawn out of live terminal characters |
| Glass | See-through blown glass with bright edges, glints and frosted markings |
| White, brown and grey bunny | Small drawn bunnies that live along the bottom of the screen |

Bunnies float up with a balloon or a bubble. Click it to pop it. A long fall leaves them dizzy.
With a brain on, pets that are out together walk over to each other and have short chats.

## Controls

| Do this | What happens |
| --- | --- |
| Click | She turns to you; the music card appears if a song is playing |
| Click again | She swims off |
| Double click | Barrel roll |
| Right click | Menu |
| Click and drag | Move her |
| **Ctrl** + mouse wheel over a pet | Make it larger or smaller, from half to double size |
| **Ctrl + Alt + O** | Hide or show everyone |
| **Ctrl + Alt + T** | Type to her |
| **Ctrl + Alt + V** | Talk to her |
| **Ctrl + Alt + L** | Let her look at the window you were using |

If the wheel does nothing, turn on **Scroll inactive windows when hovering over them** in Windows mouse settings.

## Actions

Menu, **Actions**. The orca's list has Swim, Tricks, Expressions and Rest. The bunnies have their own:
run, jump, flip, cartwheel, handstand, wave, bow, laugh, think and more.

| Action | What real orcas are doing |
| --- | --- |
| Breathe | Surfacing to take air |
| Spyhop and stare | Dives out of sight, then spyhops up from the bottom edge, huge and side-on, stares at you, slides back down tail first and swims in again from the side (on her own she only does a small spyhop) |
| Breach | Leaping clear, body bowed and belly up at the top, then falling back |
| Porpoise | Travelling fast in low leaps |
| Tail slap | Slapping with the flukes |
| Barrel roll, belly-up swim | Play |
| Echolocate | Clicking and listening for echoes |
| Chase a fish | Hunting |
| Nap | Resting one half of the brain at a time |

**Two monitors:** the main pet can cross to the other screen. Drag it to the shared edge, or choose
**Go to the other screen** (the orca's says **Swim to the other screen**).

## Moods

On by default (menu → **Moods**).

| When | She |
| --- | --- |
| 10 pm to 6 am | Naps and floats more, rests longer |
| Spotify is playing (if connected) | Dances and spins more often |
| You return after 5 minutes away | Nods hello |

## Follow my pointer

Menu → Actions → **Follow my pointer**. The orca reacts like this; bunnies run after it along the ground:

| You | She |
|---|---|
| Move the pointer | Tilts her head ("oh?"), then swims after it in smooth curves; a long way off, she arches up and over like a breaching orca, on her back at the top |
| Move it in a circle | Swims the circle with you, belly up along the top |
| Lead her up and back | Loops over with her body following the path, so she is belly up at the top, then rolls upright once level |
| Stop | Coasts to a halt a little short, turns to face it and watches |
| Stay still for 14 seconds | Dozes off |
| Move again | Yawns, then follows |

**Click her** to stop. She also stops after 3 minutes, or when the pointer has rested for 90 seconds.
She stays on the screen she is on.

## Focus timer

Menu → **Focus timer** → 15, 25 or 50 minutes. She goes to a corner and naps. When time is up she
celebrates, then reminds you to take a break.

## Reminders

Every 45 minutes (change or turn off under menu → **Reminders**) she stops, looks at you, slowly
tilts her head and thinks about water, posture and a break. **Click her** and she swims on.
No reminders during a focus session, and being away for 5 minutes restarts the countdown.

## What she remembers

Only what you approve. Say **"remember that my cat is called Miso"** and she asks first. Up to 40 short
facts are kept in one file on your computer (`memory/memories.json`). Passwords, keys and card numbers are
refused. Menu, **Her memories…** shows everything and lets you forget it.

## Letting her look at your screen

Only when you ask, with **Ctrl + Alt + L** or the menu. Windows reads the words on your own computer, and you
see them before anything is sent. Things that look like a password, key or card number are hidden, and you can
edit or delete the rest. Only the text goes to Ollama on your computer; the picture is deleted. She refuses
password managers, private windows, and sign-in or payment pages.

## Spotify (optional)

The glass card can show what you're playing and control it. This needs your own Spotify
Client ID — about three minutes of setup, and it's free.

**Spotify requires this because the app never sees your password.** You log in on
Spotify's own website; the app just receives permission to see and control what is
playing, and to read your playlist names so she can switch to one. No client
secret is used or stored, which is the correct (and only sensible) pattern for a desktop
app — anyone can unzip an `.exe`, so shipping a secret in it would leak it.

### Step 1 — Create a Spotify app

1. Go to <https://developer.spotify.com/dashboard> and log in with your normal Spotify account.
2. Accept the developer terms if prompted.
3. Click **Create app**.
4. Fill in:
   - **App name:** `Orca Pet` (anything you like)
   - **App description:** `Desktop pet that shows what I'm listening to`
   - **Redirect URI:** `http://127.0.0.1:8888/callback`
     ⚠️ **This exact string.** No trailing slash, `http` not `https`, port `8888`.
     If it doesn't match character for character, Spotify refuses to redirect back and
     you'll sit on an error page.
   - **Which API/SDKs:** tick **Web API**
5. Save.

### Step 2 — Copy your Client ID

1. Open your new app → **Settings**.
2. Copy the **Client ID** (32-ish characters).
3. Ignore **Client secret** — this app doesn't use it. Never put it anywhere.

### Step 3 — Tell the app your Client ID

Create a file named **`spotify.json`**. Put it in the **same folder as `OrcaPet.exe`**, or, when you run it
from the code, in the project folder (the one with `package.json`). Menu → **Open settings folder** opens the right one:

```json
{
  "clientId": "paste-your-client-id-here"
}
```

There's a template in the repo: `spotify.json.example`.

### Step 4 — Connect

1. **Quit** the app from the tray (the orca icon → Quit Orca) and start it again — it reads
   `spotify.json` at launch.
2. Right-click the tray icon → **Connect Spotify…**
3. Your browser opens Spotify's consent page. Click **Agree**.
4. The browser shows **"Orca is connected"** — close that tab.

The token is saved as `spotify-token.json` next to your config, so you only do this once.
To revoke, use tray → **Disconnect Spotify**, and remove the app at
<https://www.spotify.com/account/apps/>.

### What works on which account

- **Free account:** the card can show the current track and artwork.
- **Premium:** the play/pause, next and previous buttons work. Spotify restricts playback
  control to Premium — on a free account the card will say **"Premium required"** rather
  than pretending the click worked.
- **Nothing playing:** the card says "Nothing playing" and never invents a track.

### Troubleshooting

| Symptom | Cause |
| --- | --- |
| Card says "Add spotify.json, then connect" | The file is missing or the key is spelled wrong |
| Browser shows `INVALID_CLIENT: Invalid redirect URI` | The Redirect URI in the dashboard isn't exactly `http://127.0.0.1:8888/callback` |
| Nothing happens on "Connect Spotify…" | Another program is using port 8888 — change the port in both `src/main/spotify.js` and the dashboard |
| Card says "Reconnect needed" | The refresh token expired or was revoked — Disconnect, then Connect again |
| Nothing visible happens | A dialog now explains the failure, and `orca.log` next to the exe has the details |

## If something goes wrong

| What you see | What to try |
| --- | --- |
| Nothing appears | Look for the orca icon by the clock, perhaps under the **^** arrow, and check **Hide orca** is off |
| "I cannot start Ollama" | Install Ollama, then start the orca again |
| "That brain is not in Ollama" | Run the `ollama pull` line above, or pick another brain in the menu |
| `npm` is not recognised | Install Node.js, then open a new PowerShell window |
| `npm.cmd start` fails | Run `npm.cmd install` again and read the first error line |

There is a log, `orca.log`, next to `OrcaPet.exe` or in the project folder.

## What was tested

- Windows 11, with one and two screens.
- **Not tested:** a Mac with these changes, Windows 10, and other computers. Rachel's
  [original](https://github.com/unihemisphericorca/orca-desktop-pet) is made for the Mac.

## Known limits

- She floats above full-screen apps, so hide her before presenting or sharing your screen.
- The app is not signed, so Windows warns on the first start.

## What is in the folder

```
src/main/       the window, menu, chat, voice, Spotify (runs in Node)
src/renderer/   the pets: page, drawing, movement, the Skins window
assets/         the two 3D models and icons
tools/          voice installer, model and icon scripts
docs/           how it works and Rachel's development log
```

Rachel's **[How it works](docs/HOW-IT-WORKS.md)** explains the original orca.

## Credit and licence

The original was created by **Rachel** ([unihemisphericorca](https://github.com/unihemisphericorca)).
Changes by [DylanLim20](https://github.com/DylanLim20), built with the help of Claude (Anthropic).
**If you use this project or build on it, please credit the author:**

> Based on Orca Desktop Pet by Rachel (https://github.com/unihemisphericorca/orca-desktop-pet)

Reusing the code or creative work requires that credit: see [LICENSE](LICENSE).
What changed: [CREDITS.md](CREDITS.md). Tools used, with thanks: [NOTICE.md](NOTICE.md).
