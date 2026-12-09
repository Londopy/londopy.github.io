// Long-form docs bodies for the projects that warrant a full writeup.
// Keyed by project `name`. Rendered as HTML in the body of each project page.
// Projects without an entry get an auto-generated page that points at the README.

export const projectDocs = {
  "capture-bypass": `
<h2>What it is</h2>
<p><strong>capture-bypass</strong> defeats the screen-capture protection some Windows apps put on their windows, the flag that renders a window as a black rectangle in screenshots and recordings. It's a multi-crate Rust workspace with a native <code>egui</code> GUI and an Inno Setup installer, and my most-starred project.</p>

<h2>Why I built it</h2>
<p>The flag doesn't secure anything but breaks legitimate recording and bug reports. I built it to learn how the window manager enforces it.</p>

<h2>How it works</h2>
<p>It injects a payload into the target process and clears the window's display-affinity flag (<code>WDA_EXCLUDEFROMCAPTURE</code>), so the compositor stops excluding it. The workspace:</p>
<ul>
<li>a shared injection library and a CLI</li>
<li>one-shot and persistent payload DLLs</li>
<li>a thin <code>egui</code> front end with a live process list, tray mode, a watch-list, a global hotkey, and an update checker</li>
<li>a 32-bit fallback for x86 targets, and a stress tester</li>
</ul>
<p>Rust end to end, so the injection path stays small.</p>

<h2>Intended use</h2>
<p>Use it on windows you're allowed to capture: your own sessions, software you're testing, content you have the right to record. It isn't a DRM circumvention tool, so don't use it on protected content you don't own.</p>
`,

  ropesim: `
<h2>What it is</h2>
<p><strong>ropesim</strong> simulates a climbing lead fall. A dynamic rope behaves like a long, heavily damped spring; modeling it as one, ropesim integrates the motion numerically for peak impact force, rope stretch, and energy dissipation, to UIAA 101 / EN 892.</p>

<h2>Why I built it</h2>
<p>Climbers talk about fall factors and impact forces but rarely see the numbers. I built it to watch fall factor, belayer behaviour and rope properties change the peak force, and see what a factor-2 fall does.</p>

<h2>How it works</h2>
<p>The core is Rust: a damped-spring model stepped with an RK4 integrator. <code>PyO3</code> / <code>Maturin</code> expose it to Python, so the heavy loop runs at native speed and everything on top stays in Python:</p>
<ul>
<li>a full Python API for scripting and analysis</li>
<li>a CLI with 20-plus commands</li>
<li>a PySide6 desktop GUI with a 3D Vispy viewport</li>
<li>optional Rapier3D capsule-chain rope simulation, parallel batch sweeps via Rayon, a 25-rope database, and guide-mode belay-device math</li>
</ul>

<h2>Try it</h2>
<p>On PyPI: <code>pip install ropesim</code>, then use the Python API, the CLI, or the GUI. The README walks through each.</p>
`,

  drugdose: `
<h2>What it is</h2>
<p><strong>drugdose</strong> is a Python library for pre-hospital and clinical drug-dosing math. Give it a weight and a drug and it returns the weight-based dose, backed by a 49-drug database and interaction rules, so the math and lookups happen in one place instead of in your head under pressure.</p>

<h2>Why I built it</h2>
<p>It's from the EMS side of what I do. Field dosing errors come from time pressure, mental math, and juggling reference cards; a fast, tested library that does the math and flags interactions removes a class of them.</p>

<h2>What's in it</h2>
<ul>
<li>Weight-based dosing in mg/kg, mcg/kg, or flat, with pediatric caps.</li>
<li>IV drip-rate math from any rate unit to a mL/hr pump rate, plus bag duration.</li>
<li>39 interaction rules with severity and management guidance, allergy and cross-reactivity matching, and contraindication flags.</li>
<li>A 49-drug database covering EMS, cardiac, anesthesia, ICU, antibiotics, and toxicology. Pure Python, depending only on <code>rich</code> and <code>click</code>.</li>
</ul>

<h2>Try it</h2>
<p>On PyPI: <code>pip install drugdose</code>, then import it. The README covers the API and the drug database.</p>

<h2>Disclaimer</h2>
<p>drugdose is a calculation aid, not a substitute for clinical judgment, protocol, or medical direction. Always confirm doses against your local protocols before administration.</p>
`,

  timefuzz: `
<h2>What it is</h2>
<p><strong>timefuzz</strong> turns phrases like <em>"sometime next week"</em>, <em>"the Tuesday after my birthday"</em>, or <em>"end of Q3"</em> into concrete datetimes or ranges, each with a <strong>confidence score</strong> so your app knows when to ask the user to confirm. Rust core, thin Python API, shipped as compiled wheels, so you don't need a Rust toolchain.</p>

<h2>Why another date parser</h2>
<p>Parsers like <code>dateparser</code> handle "in 3 days" and "next Friday" but fall over on the harder cases:</p>
<ul>
<li><strong>Ranges and vagueness</strong>: "sometime next week" is a span, not an instant.</li>
<li><strong>Anchored relatives</strong>: "the Tuesday after my birthday" needs an anchor date from the user.</li>
<li><strong>Business calendars</strong>: "end of Q3", "next business day", "the 2nd Monday of March", "10 business days after the invoice date".</li>
<li><strong>Ambiguity</strong>: "next weekend" said on a Wednesday has two defensible readings, so timefuzz returns both instead of guessing.</li>
</ul>

<h2>What it returns</h2>
<p>Every parse gives you an <code>Instant</code>, an inclusive <code>Range</code>, or an <code>Ambiguous</code> set of candidates, each with a deterministic confidence score and the interpretation the parser chose. If nothing matches, it raises <code>ParseError</code> with the reason.</p>

<h2>Try it</h2>
<p>On PyPI: <code>pip install timefuzz</code>. Pass a phrase with an optional reference <code>now</code> and any anchor dates, then match on the result shape. The README has the full grammar reference and a cookbook.</p>
`,

  DiresQ: `
<h2>What it is</h2>
<p><strong>DiresQ</strong> is a disaster-response app that tracks the people going into a disaster. We built it at <strong>Katy Youth Hacks 2026</strong> (theme: Tech for Humanity), me on the backend and my teammate on the frontend, and it later took <strong>Bronze (3rd place) in the Software Development track at Reverie Hacks 2026</strong>.</p>

<h2>The idea</h2>
<p>When a civilian volunteer self-deploys into a flood or storm, nobody logs that they went or where they are, and everyone converges on whatever address is loudest online, so six responders crowd one street while the next has nobody. In DiresQ you join a report, check in on a timer, and check out, and each report shows how many are already on it so help spreads out.</p>

<h2>The accountability board</h2>
<p>The board shows everyone who's out, what they're doing, and how long since anyone heard from them. Miss a check-in and your row turns red on its own. "Overdue" is computed whenever the board is read, so there's no background job to forget and no timer process that can die silently.</p>

<h2>How it's built</h2>
<ul>
<li>A Flask backend with server-rendered Jinja pages, a JSON API under <code>/api</code>, and SQLite, plus 600+ tests across every route, permission rule, and the overdue math.</li>
<li>Free-text ETAs like "30 min" are parsed by <a href="https://github.com/Londopy/timefuzz">timefuzz</a> behind a confidence floor, since a timer set from a bad guess is worse than no timer.</li>
<li>Severity can come from running <strong>START triage</strong> through <a href="https://pypi.org/project/vitalscore/">vitalscore</a> instead of a guess.</li>
<li>Staffing comes from responder votes with the most cautious signal winning, so an optimistic report can't suppress a call for help.</li>
</ul>
<p>timefuzz and vitalscore are my own libraries, half the reason it came together in a weekend.</p>
`,

  nexium: `
<h2>What it is</h2>
<p><strong>nexium</strong> is my own programming language. It compiles to native code <em>through C</em>, uses automatic reference counting instead of a tracing garbage collector, and has a machine-checked <strong>effect system</strong> that says whether a function allocates, blocks, or can panic. One source tree can ship as a C library, a Python wheel, a Rust crate, or a command-line tool.</p>

<h2>Why build a language</h2>
<p>I wanted something complete enough to build everything in that's also easy to reach for when you need <em>one piece</em> of something else, without the big-runtime-versus-low-level tradeoff most languages force. So: native performance, no heavyweight runtime, and a compiler that emits whatever artifact the host project consumes.</p>

<h2>How it works</h2>
<ul>
<li>The backend lowers to C and hands off to a C compiler, so Nexium gets a mature optimiser and runs anywhere C does.</li>
<li>Reference counting (ARC) means deterministic cleanup and no stop-the-world pauses.</li>
<li>Allocation, blocking, and panic are tracked in the type system and checked at compile time, so a function's signature tells you what it can do.</li>
<li>Declare <code>artifact cabi</code>, <code>artifact python</code>, and the rest, and <code>nx ship</code> emits a DLL + header, a Python wheel, a Rust crate, or a CLI in one pass.</li>
</ul>

<h2>Example</h2>
<p>One <code>.nx</code> file, exported to C and Python at once:</p>
<pre><code>fn checksum(data: []u8) -&gt; u32 export(c) { ... }
artifact cabi   { name = "hasher" }
artifact python { name = "hasher" }</code></pre>
<p><code>nx ship hasher.nx</code> then produces the <code>.dll</code>, <code>.lib</code>, <code>.h</code>, and a <code>.whl</code> you can <code>import</code> straight into Python. The full language reference and roadmap are in the <a href="https://github.com/Londopy/nexium">repo</a>.</p>
`,

  "gesture-synth": `
<h2>What it is</h2>
<p><strong>Gesture Synth</strong> is a chord instrument you play with your hands in front of a camera. Your left hand picks the chord: the fingers you hold up set the scale degree, palm tilt sets major or minor. Your right hand shapes it: inversion, sevenths, octave with the thumb, filter with tilt, volume with height. A loop pedal records performances into four tracks against a metronome, and everything you play is drawn back as a harmony-aware scene.</p>

<h2>The idea</h2>
<p>I wanted the theory to be the interface. Four fingers and a tilted palm is a IV major; add three fingers on the right hand and it's a IV maj7. The visuals follow the harmony: the ring moves with the chord root, the note constellation is the voicing you're playing, and the circle of fifths shows where you are in the key.</p>

<h2>How it's built</h2>
<p>One codebase runs as a <strong>Tauri desktop app</strong> (native audio thread, MIDI out, ffmpeg export) and as a <strong>web app / installable PWA</strong> at the same URLs, offline after first load. Sessions are byte-identical across both, so a loop made in the browser opens on desktop and back. The stack:</p>
<ul>
<li>Rust compiled to WASM for the hot path</li>
<li>Svelte + Three.js for the reactive 3D scene</li>
<li>a Zig DSP kernel</li>
<li>a Gleam service</li>
<li>MediaPipe hand tracking feeding all of it</li>
</ul>
<p>The desktop build opens in <em>Stage</em>, a game shell with song select on the circle of fifths and rated sets; the website opens in <em>Studio</em>, the workstation layout. One switch in Settings moves between them.</p>

<h2>Try it</h2>
<p>The live web build at <a href="https://gesture-synth.onrender.com/">gesture-synth.onrender.com</a> runs in the browser with your camera. Start with a IV maj7.</p>
`,

  whumpf: `
<h2>What it is</h2>
<p><strong>WHUMPF</strong> projects an avalanche bulletin onto the mountain in 3D. A <em>whumpf</em> is the sound a weak snow layer makes as it collapses under you, the clearest sign in avalanche safety; the point is to see it before you're on the slope.</p>

<h2>The problem</h2>
<p>A published bulletin reads like "Persistent slab. N through NE aspects. Above 2400 m. 30-45 degrees. Danger: CONSIDERABLE (3)." Accurate, but it doesn't tell you whether the slope in front of you is one of those slopes. WHUMPF filters the terrain by the bulletin's own parameters and lights up every slope that matches, so you can rotate the mountain, see which bowls are loaded, and check whether your skin track crosses one.</p>

<h2>How it works</h2>
<p>Almost everything is static files; the backend is thin. A DEM (3DEP / LINZ) feeds two paths: quantized-mesh terrain through Cesium ion, and a slope / aspect / elevation computation packed into <strong>RGBA XYZ tiles</strong>. A GLSL shader reads those channels and repaints the whole range live as you drag the danger sliders, with no server round-trip per frame. The server has two bulletin adapters behind a cache and one route-analysis endpoint. No database.</p>

<h2>Status</h2>
<p>Early, but past scaffolding. The Cesium client runs, the bulletin API answers, and a full mapping client has been ported in: GPX / GeoJSON / KML, route analysis, offline tiles, Garmin export, ski runs and lifts. Next is wiring the attribute-tile pipeline to real DEM output instead of a synthetic test tile. The repo's <code>PORTING-STATUS.md</code> tracks what's proven and what isn't.</p>

<h2>Safety</h2>
<p>WHUMPF only <em>displays</em> official bulletins published by regional forecast centres; it doesn't generate, interpolate, or supplement any forecast. The overlay is a visualisation of a published product, not a recommendation, and no substitute for avalanche education, current observations, or your own judgement. Always check the source bulletin, and know that the terrain data contains errors.</p>
`,

  filekind: `
<h2>What it is</h2>
<p><strong>filekind</strong> turns one declarative spec file into a real, recognised file type on Windows, Linux, and macOS. Describe the format once and it generates everything the three operating systems need to treat your extension as a first-class type: icons, MIME registration, and the scripts that install and remove it.</p>

<h2>Why I built it</h2>
<p>Registering a custom file type means hand-writing four unrelated artifacts in four dialects: a Windows <code>.reg</code> tree, a freedesktop shared-mime-info XML plus a <code>.desktop</code> entry, a macOS <code>Info.plist</code> UTI block, and a libmagic pattern. Each is poorly documented, and one mistake means your icon doesn't show up. I wanted to write the format down once.</p>

<h2>What it generates</h2>
<p>From one <code>.filekind</code> TOML spec (name, extension, magic bytes, MIME type, icon, handler), <code>filekind build</code> writes:</p>
<ul>
<li><strong>Windows:</strong> register / unregister <code>.reg</code>, Inno and NSIS installer snippets, and an <code>.ico</code>.</li>
<li><strong>Linux:</strong> shared-mime-info XML, a <code>.desktop</code> entry, hicolor icons at every size, install / uninstall scripts, and packaging fragments.</li>
<li><strong>macOS:</strong> an <code>Info.plist</code> UTI fragment and an <code>.icns</code>.</li>
<li>A <code>magic.txt</code> libmagic pattern and a README explaining what to run.</li>
</ul>
<p>It doesn't install anything: it writes the files and points you at the generated README, so the system-changing step stays in your hands. Rust core, with a Tauri desktop app and a CLI.</p>
`,

  beam: `
<h2>What it is</h2>
<p><strong>Beam</strong> sends files and text between your devices, browser to browser, by scanning a QR code. Open the page on one device, scan the code with another, and drop files in either direction. No accounts, no uploads, no server of your own.</p>

<h2>How it works</h2>
<p>Data travels over a direct <strong>WebRTC connection</strong> between the two browsers. A tiny signalling server only introduces the peers; once they're connected, the bytes go peer-to-peer and never touch a third machine. It's a handful of static files with no build step, served from GitHub Pages.</p>

<h2>Why peer-to-peer</h2>
<p>Nothing goes through anyone's cloud and nobody keeps a copy, so only the two machines involved ever see the file. It's the quickest way to get a file from a phone to a laptop without emailing it to yourself.</p>

<h2>Try it</h2>
<p>Open <a href="https://londo.me/beam/">londo.me/beam</a> on two devices and scan.</p>
`,

  "agent-skills": `
<h2>What it is</h2>
<p><strong>agent-skills</strong> is the whole rollcall family in one install: <a href="https://github.com/Londopy/skill-rollcall">skill-rollcall</a>, <a href="https://github.com/Londopy/mcp-rollcall">mcp-rollcall</a>, <a href="https://github.com/Londopy/settings-effective">settings-effective</a>, and <a href="https://github.com/Londopy/git-attribution">git-attribution</a>. Each one makes a step a coding agent normally does silently legible again, and each reads the files of whichever agent you're in: Claude Code, Codex, Cursor, Gemini CLI, Copilot, VS Code, Windsurf, OpenCode.</p>

<h2>What each tool does</h2>
<p>Coding agents register skills, start MCP servers, merge settings files, and sign commits, and tell you nothing until something's missing. Each keeps those in a different place (<code>~/.claude</code>, <code>~/.codex</code>, <code>~/.agents</code>, <code>~/.cursor</code>, <code>~/.gemini</code>). Each tool rebuilds one step from disk, with the reasons attached, then repairs or reports:</p>
<ul>
<li><strong>skill-rollcall</strong>: which skills registered for which host, which are new, which will never show up and why, and whether a skill folder passes the Agent Skills spec.</li>
<li><strong>mcp-rollcall</strong>: which MCP servers will fail to connect and why, and what each costs in tools and context, read from each host's own config shape.</li>
<li><strong>settings-effective</strong>: every Claude Code setting in effect, which file decided it, and why the value you set isn't applying. Runs from any host.</li>
<li><strong>git-attribution</strong>: whether AI co-author trailers are landing in your history, where each agent's switch lives (Codex's is a workspace policy with nothing local to flip), which commits carry them, and how to scrub and block them.</li>
</ul>

<h2>How it's built</h2>
<p>Each tool is a single stdlib-only Python script that also runs as a plain CLI, read-only unless you pass <code>--apply</code>, with <code>--json</code> and <code>--strict</code> for tooling and CI. Every skill also lives in its own repo, the source of truth; the copies here are synced from upstream, pinned in a lock file, and CI fails if they drift. The layout follows the <a href="https://agentskills.io">Agent Skills</a> standard, so one <code>npx skills add Londopy/agent-skills</code> installs into any of 79 agents.</p>
`,

  statusmith: `
<h2>What it is</h2>
<p><strong>statusmith</strong> is a tray app for writing your own Discord <strong>Rich Presence</strong> (the "Playing…" card with details, state, images, timers, party size and buttons) and switching between saved presets from the system tray. Windows, macOS and Linux.</p>

<h2>Why it exists</h2>
<p>Games get Rich Presence for free and people don't, because it's an API with no setting for it. Other tools either want your account token, the password to your whole Discord account, or make you keep a script running. I wanted a real app that needs neither.</p>

<h2>How it works</h2>
<p>It talks to the Discord client already running on your machine over its <strong>local Rich Presence pipe</strong>, the same way a game does. The handshake is with the desktop client on localhost, so <em>statusmith never sees your account token</em> and there's no credential to leak. If Discord isn't running, there's nothing to talk to.</p>
<ul>
<li>Each Discord application you register becomes one headline ("Playing <em>life</em>", "Listening to <em>lofi</em>"), and you pick which one is active.</li>
<li>Presets have details, state, large/small images, hover text, party size and up to two link buttons. Edits save as you type.</li>
<li>Live variables and rotation let the presence change on its own instead of sitting static.</li>
<li>A Nexium SDK lets programs written in <a href="/projects/nexium/">my own language</a> drive the presence directly.</li>
</ul>

<h2>How it's built</h2>
<p>It's a <strong>Tauri 2</strong> desktop app (web front end, Rust core), with the IPC against Discord's pipe done by hand instead of through a heavyweight SDK. The SDK layer is written in <a href="/projects/nexium/">Nexium</a>, which makes statusmith the first thing I've shipped that runs Nexium in production, not just in its test suite. Python handles the build side, and it ships with cross-platform builds and auto-update.</p>
<p><sub>GitHub reports those <code>.nx</code> files as Zig because Nexium isn't in Linguist yet; the repo pins <code>linguist-language=Zig</code> as the closest grammar until it is.</sub></p>
`,

  "point-of-origin": `
<h2>What it is</h2>
<p><strong>Point of Origin</strong> is a side-scrolling platformer where the puzzle is the ground. I built it for the <strong>World's First Game Jam</strong> (September 2026, theme <strong>ORIGIN</strong>), and it runs in the browser with nothing to download.</p>

<h2>The idea</h2>
<p>You're shown how something ended and asked where it began. You wake among the ruins of a structure that <em>grew</em> there; your lantern shows only its ghost in a small circle, so you run and jump through the ruins to piece the full shape from memory. Then you find the cell it grew from, plant a seed, get clear, and press Grow.</p>
<p>The living cells rise as solid ground, <strong>gold where they match the outline, red where they don't</strong>. Get it exact and the door opens, and the growth you made is the bridge to it. The puzzle and the platforming are the same object.</p>

<h2>Why it's hard</h2>
<p>It's a <strong>reverse cellular automaton</strong>. Running a growth law forward is trivial; finding which starting cell produces a given final pattern is hard, because the forward rule loses information. You're inverting a simulation by reading its output.</p>
<p>Living growth also overgrows whoever is standing in it, so move away from your seed before you grow it, or run.</p>

<h2>How it's built</h2>
<ul>
<li>Odin runs the cellular-automaton simulation, compiled to a native DLL so the grid steps fast enough to be a real-time mechanic instead of a turn.</li>
<li>Nexium (<a href="/projects/nexium/">my own language</a>) drives the build, the binding generation and the level pipeline.</li>
<li>Unity 6 is the game itself, calling into the Odin simulation through generated bindings.</li>
<li>Houdini and Blender for the assets.</li>
</ul>
<p>Four languages, a native interop boundary and a custom level format, on a jam deadline. The Nexium tooling is what makes it more than a jam entry to me: a second production user of a language I wrote.</p>

<h2>Play it</h2>
<p>It runs in the browser or downloads from <a href="https://londopy.itch.io/point-of-origin">itch.io</a>. It takes about a minute to see the core idea.</p>
`,

  HideDesktopApps: `
<h2>What it is</h2>
<p><strong>HideDesktopApps</strong> is a small Windows tray utility that hides your desktop on a hotkey and brings it back when you press it again. Desktop icons, the taskbar, and every open window each get their own shortcut: <code>Ctrl+Alt+H</code> clears the icons, <code>Ctrl+Alt+T</code> hides the taskbar.</p>

<h2>Why I built it</h2>
<p>The same annoyance kept coming up: a Wallpaper Engine wallpaper buried under icons, or a screen share about to expose a desktop full of files. Windows buries an icon toggle in the right-click menu and has nothing for a one-shot clean slate, so I wrote the missing shortcut.</p>

<h2>How it works</h2>
<p>It's a native tray app in <strong>Rust</strong>: no Electron, no runtime, a few MB resident. It talks to the Win32 shell directly, toggling the desktop's icon container, the taskbar's app bar, and the windows themselves. Hotkeys are registered globally at the OS level, so they work whatever has focus. Windows are only hidden, never closed or moved, so everything comes back as it was.</p>

<h2>Install</h2>
<p>Builds are on the <a href="https://github.com/Londopy/HideDesktopApps/releases">releases page</a>, and the repo carries a <strong>Scoop</strong> manifest, so it installs and updates as a managed package instead of a zip you have to re-download:</p>
<pre><code>scoop install https://raw.githubusercontent.com/Londopy/HideDesktopApps/main/scoop/HideDesktopApps.json</code></pre>
`,

  nxtls: `
<h2>What it is</h2>
<p><strong>nxtls</strong> is cryptography and a TLS 1.3 client written entirely in <a href="/projects/nexium/">Nexium</a>, my own language: no C libraries, no <code>@cImport</code>, and not one <code>unsafe</code> block, so a reviewer can read it end to end. It lets Nexium programs verify signatures and speak HTTPS without handing their security to a C library. Its first user is a Discord helper that checks the Ed25519 signature on every request and talks to Discord over its TLS client; <a href="/projects/nexium-discord/">nexium-discord</a>, my Discord bot library for Nexium, connects with it too.</p>

<h2>What's in it</h2>
<ul>
<li><strong>Primitives</strong>: SHA-256, SHA-384 and SHA-512, HMAC with a constant-time <code>verify</code>, HKDF with TLS 1.3's <code>expand_label</code>, X25519 and ChaCha20-Poly1305 in constant time, and secure randomness from the operating system on every platform, Windows included.</li>
<li><strong>Signature verification</strong>: Ed25519 (strict in the ways libsodium is), ECDSA on P-256 and P-384, and RSA PKCS #1 v1.5 and PSS, on top of a strict DER reader and a small Montgomery bignum.</li>
<li><strong>X.509</strong>: path building across cross-signed CAs, validity periods, CA constraints and path lengths, key usage, host names with wildcards, and IPv4 and IPv6 addresses.</li>
<li><strong>TLS 1.3</strong>: a client with ChaCha20-Poly1305 and X25519 that handles HelloRetryRequest, KeyUpdate, and servers that ask for a client certificate. The protocol core is bytes in, bytes out, with a separate type to run it over TCP.</li>
</ul>

<h2>How it's tested</h2>
<p>Every module is checked against its published vectors (FIPS 180-4 and RFCs 4231, 5869, 7748, 8032, 8439 and 8448) and against Python's <code>cryptography</code> package, which a generator script uses as an oracle while re-deriving every constant table from its definition. <code>cryptography</code>'s own path validation judges the X.509 code on 80 chains and 14 malformed certificates. The TLS client replays 36 recorded exchanges byte for byte, runs against OpenSSL 3's <code>s_server</code> in twelve configurations (including the ones it must refuse: the wrong host, an expired certificate, TLS 1.2), and connects live to Discord, GitHub, Google and Cloudflare by name and by IP address. CI runs all of it on Linux, Windows and macOS, and fails any module that grows an <code>unsafe</code> block, a mutable global, or a foreign call.</p>

<h2>Caveats</h2>
<p>It's new, and nobody who knows TLS has reviewed it yet; the README says so, and that review is next. It doesn't check certificates for revocation yet: no OCSP, no CRLs. Until then, treat it as a careful reading of the RFCs, not something to trust with anything that matters.</p>
`,

  "the-long-fork": `
<h2>What it is</h2>
<p><strong>the-long-fork</strong> is a repo whose only purpose is to be forked, one link at a time, as deep as it'll go. You fork the <em>current tip</em> (never the root), add one line to <code>CHAIN.txt</code>, and pass it on. The goal is the deepest fork-of-a-fork chain on GitHub; the code does nothing.</p>

<h2>How a link works</h2>
<p>Each line reads <code>depth | username | date | prev-hash | cell | note</code>. The hash is the first 12 hex characters of the SHA-256 of the line above, so every link is pinned to the one before it, and the cell lets each link set one character of a shared 64×32 ASCII canvas that fills in as the chain grows. A <a href="https://londo.me/the-long-fork/link/">link helper</a> reads your parent's chain and writes the exact line for you, and a self-check workflow in your fork tells you whether the link is right before anyone else looks.</p>

<h2>The tracker</h2>
<p>Twice a day a GitHub Action walks the whole fork network and rebuilds the picture. Two people can fork the same tip, so the chain becomes a tree. The <strong>main chain</strong> is the longest path from the root (on a tie, the earlier fork wins), and a side branch that grows longer takes over. If nothing lands for seven days the page says <strong>CHAIN STALLED</strong>. The tracker publishes <code>STATUS.txt</code>, a live depth badge, and the <a href="https://londo.me/the-long-fork/">site</a>, which always knows where the tip is.</p>

<h2>Join it</h2>
<p><a href="https://londo.me/the-long-fork/tip/">Fork the tip</a>, add your line, and commit it as <code>link &lt;depth&gt;: &lt;your-username&gt;</code>. There's no pull request; your fork is your link. One link per human, and don't delete your fork afterwards.</p>
`,

  "nexium-discord": `
<h2>What it is</h2>
<p><strong>nexium-discord</strong> is a Discord bot library for <a href="/projects/nexium/">Nexium</a>, written in Nexium over its standard library's <code>std.http</code> and <code>std.websocket</code>, with TLS from <a href="/projects/nxtls/">nxtls</a>. A bot is a loop over <code>bot.next()</code>: the events it wants come back as values to <code>match</code> on, and everything the gateway needs to stay connected (identifying, heartbeats, resuming a dropped session, reconnecting with growing waits) happens inside. Answers go out through REST calls on the same <code>bot</code>, with Discord's rate limits waited out.</p>

<h2>What's in it</h2>
<ul>
<li><strong>The gateway</strong>: Discord's Gateway protocol (v10) as a state machine with no socket in it, so tests can run whole sessions on made-up clocks: heartbeats, resumes, Reconnect and Invalid Session, a connection that stops acknowledging heartbeats, and the close codes no retry fixes.</li>
<li><strong>Messages and interactions</strong>: messages built from parts (text, embeds, buttons, select menus, forms) with Discord's limits applied once, when they're built; slash commands with options, subcommands and autocomplete; and the answers to all of them.</li>
<li><strong>TLS</strong>: nxtls over the system's trusted roots, or the platform's own TLS (SChannel) on Windows, which keeps its roots in a store instead of a file.</li>
</ul>

<h2>How it's tested</h2>
<p>A scripted Discord plays through its own transport: a gateway session from Hello to a dispatch, a dropped connection resumed at the URL Discord gave, a refused token, a 429 waited out, slash commands registered. CI runs it on Linux, macOS and Windows, and it's been checked live from Linux and Windows through both SChannel and nxtls. The gateway, message, interaction and command code come from a bot that has run on them since September 2026.</p>

<h2>Status</h2>
<p>0.2.0 covers a bot's everyday: messages, slash commands and their answers, buttons, menus, forms and reactions. Not yet: sharding (for bots in more than 2,500 servers), voice, the gateway's zlib compression, and file uploads. It needs Nexium 1.4 or later and runs on Linux, macOS, the BSDs and Windows.</p>
`,
};
