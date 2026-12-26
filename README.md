# VoiceDesk

A tiny, bilingual voice-first browser assistant for students and everyday desk tasks. VoiceDesk is intentionally **not** an unrestricted device controller. It translates a narrow list of Hindi and English commands into local, predictable actions, and offers a keyboard fallback.

## Run locally

Clone the repository, navigate to its root, then run:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Visit http://127.0.0.1:8000 in a modern browser. No account, package installation or API key is required. Use typed commands in any browser with native ES modules. Speech recognition is optional and depends on browser and OS support (for example, Chromium-family browsers); HTTPS or localhost may be required. Closing the page stops the timer. Data is not synchronized across devices.

## Commands

| Capability | English | Hindi |
|--|--|--|
| Help | `help` | `मदद` |
| Local time | `time` | `समय` |
| Date | `date` | `आज की तारीख` |
| Focus timer (1–120 min) | `timer 5 minutes` | `५ मिनट का टाइमर लगाओ` |
| Cancel timer | `cancel timer` | `टाइमर बंद करो` |
| Basic calculator | `calculate 12.5 * 3` | `गणना १२ * ३` |
| Save note | `add note Revise chapter 3` | `नोट लिखो अध्याय ३ पढ़ें` |
| Show notes | `show notes` | `नोट्स दिखाओ` |
| Clear notes | `clear notes` | `सारे नोट्स हटाओ` |

Choose the speech language before listening. Opt in to recognition, click Speak, review the transcription, then click Run. Dictation errors can be corrected in the command field. Saving notes and clearing all notes prompt for explicit confirmation; cancelling leaves the notes unchanged. Calculator accepts only two numbers and one of +, -, *, /, × or ÷; it never evaluates code.

## Privacy and boundaries

- No application backend, analytics, remote AI or API calls are written into this project.
- The optional browser/OS speech recognition engine can process microphone audio on its own remote servers. It requires opt-in and one-shot microphone activation; this application does not provide or independently verify offline speech recognition.
- Notes are stored using browser localStorage for the local site origin (plain text, not encrypted). Don't store credentials or sensitive information. Clearing browser site data removes them.
- The timer runs within the open browser page, not as a system alarm; sleeping or closing the tab may delay or prevent completion.
- The allowlist rejects unrecognized commands, arbitrary shell/code, filesystem access, app control, and external communications. Speech is treated as untrusted text, not automatic authorization.
- This project is a first release: compatible-browser speech quality and permission handling can vary. The keyboard workflow is always available.

## Tests and contribution

Run the built-in Node.js unit tests (Node 18+):

```sh
npm test
```

Tests cover parsing, bilingual aliases, numeric limits, rejected commands, note confirmation, and storage. For UI checks, start the server and try the command examples, cancel and confirm a note, reload, and test your browser's optional speech flow. Open issues with the exact command, browser version, expected result and actual result. Please do not include private notes or recordings. Contributions should add tests for command grammar changes, avoid remote network dependencies, and retain confirmation boundaries.

MIT licensed. This is a newly created project, not an established adoption or usage claim.
