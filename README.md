<p align="center"><img src="assets/logo.png" width="96" alt=""></p>

# Na My Voice

Record your own voice, in your own accent, and hand it to your AI assistant for videos, ads, animations, motion and designs. "Na my voice" is Nigerian Pidgin for "it's my voice".

**[Try it in your browser](https://benard420.github.io/na-my-voice/)**

AI voices cost credits, and few of them sound like where you are from. If you can speak the line, you don't need them. Na My Voice is free, open source, and runs on your own device.

![The recorder with a script line, voice choices and sliders](assets/screenshot.png)

## What it does

- Shows your script one line at a time, or records freely.
- Record, pause, continue, play back, and keep every take until you choose one.
- Removes background noise such as a fan or a generator. It is on for new recordings, and one switch brings the untouched recording back.
- Changes how you sound, in three groups: People (Woman, Man, Child, Old woman, Old man), Marketing (Narrator, Storyteller, Radio host, Podcast, Promo, Movie trailer, Stadium) and Characters (Robot, Auto-tune, Cartoon, Giant, Whisper, Phone call, Megaphone). Fine-tune it with Pitch, Depth, Bass, Brightness, Tuning and Speed.
- Makes captions. Each line you read from a script comes with an SRT file, timed to your words, and the word you are saying lights up as it plays.
- Tightens pauses. One switch shortens the long gaps and takes out an "erm" that stands alone.
- Fits a line to its time. If a line has 4 seconds, one switch brings a longer take down to it gently, or tells you it is too long.
- Casts a script. Write `Ada: Is the road free?` and choose Ada's voice once. All her lines follow.
- Hands the audio to your assistant, or downloads it as WAV.
- Works inside [Figma](#in-figma) and beside [any website in Chrome](#in-chrome).

It does not change your accent, clone your voice, or turn typed words into speech.

## Get it

**Claude Code**

```
/plugin marketplace add Benard420/na-my-voice
/plugin install na-my-voice@sandra-benard-studio
```

Then say: "I want to record the voiceover for this video myself."

**Codex, and other assistants that read skills**

Copy the folder `skills/na-my-voice` into `~/.agents/skills/`, restart, and ask the same way.

**No assistant**

Open [benard420.github.io/na-my-voice](https://benard420.github.io/na-my-voice/) in your browser. Press Download when you are happy with a take. Your recording stays on your device. Press Write a script to add your own words, or put the lines in the link: `#title=My+advert&line=First+line&line=Second+line`.

## In Figma

Put your voice on your frames, so the file explains itself when you are not in the call.

1. [Download this project](https://github.com/Benard420/na-my-voice/archive/refs/heads/main.zip) and unzip it.
2. In the Figma desktop app, open any design file and choose Plugins, Development, Import plugin from manifest. Pick `figma-plugin/manifest.json`.
3. Select your frames, type what you want to say on each one, and press Record. The recorder opens in your browser, because Figma does not let plugins use the microphone.
4. Record, press Copy, go back to Figma and paste. Each recording finds its own frame.

Play all moves through the file from frame to frame while you talk. You can change the voice, tighten the pauses, or download everything with captions. The recordings are kept inside the Figma file, so anyone who has the file and this plugin can hear them. Prototypes and people without the plugin do not play them.

## In Chrome

1. [Download this project](https://github.com/Benard420/na-my-voice/archive/refs/heads/main.zip) and unzip it.
2. Open `chrome://extensions`, turn on Developer mode, press Load unpacked and pick the `chrome-extension` folder.
3. Press the Na My Voice button in the toolbar. The recorder opens beside the website you are on.

Select words on any page, right-click and choose "Record this in my voice". They arrive as a script, one sentence a line. The extension only sees words you send it this way, and it connects to nothing.

## Where the microphone works

| Where you use it | How it opens | Microphone |
|---|---|---|
| Claude Code or Codex on your computer | A page at `localhost` | Yes |
| Claude chat, at claude.ai in a browser | A private artifact in your account | Yes |
| The web page, in a browser on a computer or phone | [benard420.github.io/na-my-voice](https://benard420.github.io/na-my-voice/) | Yes |
| Chrome, beside any website | The Chrome extension | Yes. Chrome asks once, in a tab |
| Figma | The web page, opened by the plugin | Yes, on the web page |
| Claude phone apps | The same artifact | No. Use "Add an audio file" with a voice note |

On your computer it needs [Node](https://nodejs.org) 18 or newer. There is nothing else to install.

## Your voice stays yours

- Changing the voice happens in your browser. No AI model, no account, no upload.
- On your computer, `serve.mjs` listens only to your own machine and saves files into your project folder.
- In Claude chat, recordings you send are stored in your own private artifact, so your Claude can read them.
- The page loads one font from Google Fonts. Nothing about your recording is sent with it.
- The skill tells assistants never to clone a recording or upload it to another service unless you say yes.

Please don't use it to pretend to be a real person.

## How the voice changing works

It finds the pitch of your voice, cuts the speech into one piece per vocal beat, and lays the pieces back at a new pitch, size and speed (the method is called PSOLA). It measures how you already sound first, so "Woman" on a deep voice shifts a lot and on a high voice shifts little. It works best on one person speaking in a quiet room.

## Limits

- One take can be 15 minutes. In Claude chat, a take with a changed voice can be about 3 and a half minutes, and an artifact holds 100 MB in total.
- Captions need a script. They come from lining your words up with the sound, so they are usually within about a tenth of a second, and less exact around long pauses.
- Figma plugin recordings can be up to 4 MB each.
- Safari has not been tested yet.

## Working on it

`directory/` is the edition for Claude's plugin directory, which accepts only text and pictures. Its skill opens the web page with the script in the link, instead of carrying the recorder.

`skills/na-my-voice/recorder/index.html` is the whole page, with no build step. The web page is that same file on the `gh-pages` branch, next to `assets/preview.png`. The tests need [Playwright](https://playwright.dev):

```
node tests/recorder.test.js
node tests/voice.test.js
node tests/link.test.js
node tests/edit.test.js
node tests/addons.test.js
```

`chrome-extension/` and `figma-plugin/` carry copies of the same sound code. After changing the recorder or `figma-plugin/ui.src.html`, run `node tools/build.mjs`.

## Similar projects

[Voiceover Studio](https://github.com/Saba-Burduli/voiceover-plugin) records your voice for Claude Code demo videos in a Mac terminal. [Voicebox](https://github.com/jamiepine/voicebox) clones voices with AI on your own computer.

## Credits

Ideated and built by [Sandra Benard Studio](https://www.sandrabenard.com). Made by Sandra Benard, with Claude as collaborator. [MIT licence](LICENSE).
