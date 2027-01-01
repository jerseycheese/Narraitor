# Releases

Releases get tagged manually from `develop` and fast-forwarded to `main`. Each entry below covers what's in the tag, what's known to still be in flight, and what's lined up next. The full release process lives in [release-process.md](public_docs/development/release-process.md).

---

## v1.13.5 - 2027-01-01

v1.13.5 fixes two ways a provider key could go wrong: one could be sent to a different provider than the one it was typed for, and one could be lost when two tabs were open. It also stops several more ways saved work could be lost or damaged.

**What's in this release**

Provider keys:

- Picking a different provider in the setup wizard clears the typed key, so it only goes to the provider it was typed for. Changing a custom address clears it too ([#2465](https://github.com/jerseycheese/Narraitor/pull/2465), for [#2464](https://github.com/jerseycheese/Narraitor/issues/2464)).
- With two tabs open, changing a provider in one no longer deletes a key added in the other, or brings back a removed one ([#2467](https://github.com/jerseycheese/Narraitor/pull/2467), for [#2466](https://github.com/jerseycheese/Narraitor/issues/2466)).
- A story turn that fails on a rejected key or a rate limit now says so, where it used to offer only a retry ([#2425](https://github.com/jerseycheese/Narraitor/pull/2425), for [#2421](https://github.com/jerseycheese/Narraitor/issues/2421)).
- The landing page and Settings say more exactly where your key goes ([#2417](https://github.com/jerseycheese/Narraitor/pull/2417)).

Saved data:

- One failed read of browser storage no longer erases every saved world. The page asks you to reload, and the reload brings them back ([#2437](https://github.com/jerseycheese/Narraitor/pull/2437)).
- Choices saved in another tab are kept ([#2453](https://github.com/jerseycheese/Narraitor/pull/2453), for [#2451](https://github.com/jerseycheese/Narraitor/issues/2451)), and using an item no longer wipes the Choice History ([#2435](https://github.com/jerseycheese/Narraitor/pull/2435), for [#2433](https://github.com/jerseycheese/Narraitor/issues/2433)).
- Reloading while an item is being used no longer loses the item ([#2436](https://github.com/jerseycheese/Narraitor/pull/2436), for [#2434](https://github.com/jerseycheese/Narraitor/issues/2434)).
- An item count the AI writes as text no longer corrupts the stack ([#2456](https://github.com/jerseycheese/Narraitor/pull/2456), for [#2455](https://github.com/jerseycheese/Narraitor/issues/2455)).
- A word like "broke" in a passage no longer removes every item the passage names. The word and the item now have to be in the same sentence ([#2440](https://github.com/jerseycheese/Narraitor/pull/2440), for [#2439](https://github.com/jerseycheese/Narraitor/issues/2439)).
- Leaving a story keeps its saved scene count ([#2459](https://github.com/jerseycheese/Narraitor/pull/2459), for [#2458](https://github.com/jerseycheese/Narraitor/issues/2458)).

Backups and imports:

- Backups include each session's scene ([#2442](https://github.com/jerseycheese/Narraitor/pull/2442), for [#2441](https://github.com/jerseycheese/Narraitor/issues/2441)).
- An import that could only be partly saved now says so, where it used to report success ([#2454](https://github.com/jerseycheese/Narraitor/pull/2454), part of [#2450](https://github.com/jerseycheese/Narraitor/issues/2450)).

Stories and worlds:

- The narrator can find a story's own past choices again, and deleting a story removes them ([#2444](https://github.com/jerseycheese/Narraitor/pull/2444), for [#2443](https://github.com/jerseycheese/Narraitor/issues/2443)).
- If the first scene fails to generate, the story stays empty with a Retry button, and no stock opening is saved in its place ([#2452](https://github.com/jerseycheese/Narraitor/pull/2452), for [#2445](https://github.com/jerseycheese/Narraitor/issues/2445)).
- The ending loading screen only shows on the story whose ending is being written ([#2429](https://github.com/jerseycheese/Narraitor/pull/2429), for [#2427](https://github.com/jerseycheese/Narraitor/issues/2427)).
- A new world needs at least one attribute and one skill, so a character can always be made for it ([#2424](https://github.com/jerseycheese/Narraitor/pull/2424), for [#2419](https://github.com/jerseycheese/Narraitor/issues/2419)).
- World suggestions made without a key are labeled as starter suggestions ([#2449](https://github.com/jerseycheese/Narraitor/pull/2449), for [#2446](https://github.com/jerseycheese/Narraitor/issues/2446)).
- The World Type drop-down keeps what you picked, and the recovery prompt's "Start fresh" button is now "Not now", which is what it does ([#2430](https://github.com/jerseycheese/Narraitor/pull/2430), for [#2399](https://github.com/jerseycheese/Narraitor/issues/2399)).
- On a world page, character portraits are bigger ([#2448](https://github.com/jerseycheese/Narraitor/pull/2448)) and a long character list gets the full width ([#2462](https://github.com/jerseycheese/Narraitor/pull/2462)).
- Deleting a character now warns that their stories, journal and saved sessions go too ([#2417](https://github.com/jerseycheese/Narraitor/pull/2417)).
- A lost connection gets its own message ([#2432](https://github.com/jerseycheese/Narraitor/pull/2432), for [#2428](https://github.com/jerseycheese/Narraitor/issues/2428)), and a few other messages say what to do next ([#2418](https://github.com/jerseycheese/Narraitor/pull/2418)).

`semver` and `ws` are updated to clear security advisories ([#2426](https://github.com/jerseycheese/Narraitor/pull/2426), [#2463](https://github.com/jerseycheese/Narraitor/pull/2463)). The remaining change removes unused styles.

**Known incomplete**

- Restoring a backup on a nearly full disk can still leave a mix of old and new data after a reload. It now warns you ([#2450](https://github.com/jerseycheese/Narraitor/issues/2450)).
- Worlds, items and choice history already lost to these bugs can't be brought back without a backup.
- Choices saved before this release stay stored under a shortened story id, so the narrator still can't find those, and deleting the story leaves them behind.
- A browser without `BroadcastChannel` doesn't get the two-tab fix for provider keys.
- Chapters, scene state and the thread-ledger ending gate remain switched off.

**What's next**

- v1 takes bug fixes only. The rest of [#2450](https://github.com/jerseycheese/Narraitor/issues/2450) is next.

---

## v1.13.4 - 2026-12-14

v1.13.4 fixes a bug that could erase every saved world, along with other ways saved work could be lost, left half replaced, or kept after a delete. It also fixes a few cases where generation stopped or a story showed the wrong screen.

**What's in this release**

Saved data:

- Reopening the browser straight onto a world's edit page no longer erases every saved world. A store can't save until it has read what's already there ([#2415](https://github.com/jerseycheese/Narraitor/pull/2415), for [#2414](https://github.com/jerseycheese/Narraitor/issues/2414)).
- A first visit no longer drops into memory storage, where nothing is saved for the rest of the visit ([#2411](https://github.com/jerseycheese/Narraitor/pull/2411), for [#2410](https://github.com/jerseycheese/Narraitor/issues/2410)).
- A save the browser aborts is retried once, in order, before the storage warning shows ([#2401](https://github.com/jerseycheese/Narraitor/pull/2401), for [#2396](https://github.com/jerseycheese/Narraitor/issues/2396)).
- Unsaved edits stay put on the character edit page when the portrait changes ([#2370](https://github.com/jerseycheese/Narraitor/pull/2370), for [#2369](https://github.com/jerseycheese/Narraitor/issues/2369)), and on the world edit page when a background image arrives ([#2373](https://github.com/jerseycheese/Narraitor/pull/2373), for [#2371](https://github.com/jerseycheese/Narraitor/issues/2371)).
- The character wizard saves its draft as the player types ([#2376](https://github.com/jerseycheese/Narraitor/pull/2376), for [#2372](https://github.com/jerseycheese/Narraitor/issues/2372)).
- Editing an attribute keeps its starting value and category ([#2404](https://github.com/jerseycheese/Narraitor/pull/2404), for [#2399](https://github.com/jerseycheese/Narraitor/issues/2399)).

Backups and imports:

- Choosing a file to import now asks before it replaces anything ([#2391](https://github.com/jerseycheese/Narraitor/pull/2391), for [#2390](https://github.com/jerseycheese/Narraitor/issues/2390)).
- A damaged backup is refused before anything is written. If a write fails partway, the old data is put back ([#2403](https://github.com/jerseycheese/Narraitor/pull/2403), for [#2397](https://github.com/jerseycheese/Narraitor/issues/2397)).
- Backups include the choice history the narrator reads, and a tab that has stopped saving no longer reports a successful import ([#2406](https://github.com/jerseycheese/Narraitor/pull/2406), for [#2398](https://github.com/jerseycheese/Narraitor/issues/2398)).
- Backups of worlds with off-format attributes or skills restore again, including ones already exported ([#2389](https://github.com/jerseycheese/Narraitor/pull/2389), for [#2388](https://github.com/jerseycheese/Narraitor/issues/2388)).

Stories and endings:

- "New Story" on the ending screen asks before it deletes the finished story ([#2405](https://github.com/jerseycheese/Narraitor/pull/2405), for [#2402](https://github.com/jerseycheese/Narraitor/issues/2402)).
- A finished story keeps its ending when another story starts ([#2367](https://github.com/jerseycheese/Narraitor/pull/2367), for [#2366](https://github.com/jerseycheese/Narraitor/issues/2366)), and one story's ending no longer takes over another's play screen ([#2408](https://github.com/jerseycheese/Narraitor/pull/2408), for [#2407](https://github.com/jerseycheese/Narraitor/issues/2407)).
- Leaving a story mid-turn and coming straight back no longer offers the answered choice again ([#2360](https://github.com/jerseycheese/Narraitor/pull/2360), for [#2359](https://github.com/jerseycheese/Narraitor/issues/2359)).
- Deleting a story also clears its latest choices from the browser and from backups ([#2413](https://github.com/jerseycheese/Narraitor/pull/2413), for [#2412](https://github.com/jerseycheese/Narraitor/issues/2412)). A turn still being written when its story is deleted is dropped ([#2374](https://github.com/jerseycheese/Narraitor/pull/2374), for [#2364](https://github.com/jerseycheese/Narraitor/issues/2364)).

AI providers:

- A line break or curly quote in a custom provider prompt no longer stops generation ([#2387](https://github.com/jerseycheese/Narraitor/pull/2387), for [#2386](https://github.com/jerseycheese/Narraitor/issues/2386)).
- `gemini-2.5-pro` gets a thinking budget of 128 instead of 0 ([#2404](https://github.com/jerseycheese/Narraitor/pull/2404), for [#2399](https://github.com/jerseycheese/Narraitor/issues/2399)).
- Generating an Original World no longer asks the AI for one inspired by "the undefined universe" ([#2383](https://github.com/jerseycheese/Narraitor/pull/2383), for [#2365](https://github.com/jerseycheese/Narraitor/issues/2365)).
- AI routes check the provider type properly ([#2392](https://github.com/jerseycheese/Narraitor/pull/2392)), and the OpenRouter policy lookup has a size limit and a deadline ([#2394](https://github.com/jerseycheese/Narraitor/pull/2394)).

`ws` moves to 8.23.1 to clear a high-severity advisory ([#2375](https://github.com/jerseycheese/Narraitor/pull/2375)). The remaining changes are tests, docs and cleanup.

**Known incomplete**

- Worlds already erased by the edit page bug need a backup import. This release can't bring them back.
- If the current story was deleted before this release, its latest choices stay in the browser until another story replaces them.
- Backups made before this release have no choice history in them. Importing one leaves the current history alone.
- The World Type drop-down can keep showing "Original World" after another type is picked, and "Start fresh" on the recovery prompt still resumes the saved story ([#2399](https://github.com/jerseycheese/Narraitor/issues/2399)).
- The `gemini-2.5-pro` change hasn't been tried with a real key.
- Chapters, scene state and the thread-ledger ending gate remain switched off.

**What's next**

- v1 takes bug fixes only. The rest of [#2399](https://github.com/jerseycheese/Narraitor/issues/2399) is next.

---

## v1.13.3 - 2026-11-29

v1.13.3 moves Gemini providers saved on `gemini-2.5-flash` to `gemini-3.6-flash`, ahead of Google's 2026-12-01 reroute of the older model to a smaller one.

**What's in this release**

- A saved Gemini provider on `gemini-2.5-flash` switches to `gemini-3.6-flash` the next time the app loads. The saved key and any other model choice stay as they were ([#2361](https://github.com/jerseycheese/Narraitor/pull/2361)).
- The switch happens once, so picking `gemini-2.5-flash` again afterwards sticks.
- The FAQ advice for slow turns now names `gemini-3.6-flash`.

**Known incomplete**

- The live contract test wasn't run against `gemini-3.6-flash`, so no real call to it backs this release.
- Choices left over from deletes made before v1.13.2 stay in the browser.
- Chapters, scene state and the thread-ledger ending gate remain switched off.

**What's next**

- v1 takes bug fixes only. Chapters won't be switched on ([#2265](https://github.com/jerseycheese/Narraitor/issues/2265)).

---

## v1.13.2 - 2026-11-29

v1.13.2 moves the default Gemini text model to `gemini-3.6-flash` ahead of Google's 2026-12-01 reroute of `gemini-2.5-flash` to a smaller model. It also fixes a set of ways a story could be lost, overwritten, or left behind after a reload, a second tab, or a delete.

**What's in this release**

- The default Gemini text model is now `gemini-3.6-flash`, sent with the minimal thinking level ([#2339](https://github.com/jerseycheese/Narraitor/pull/2339) and [#2342](https://github.com/jerseycheese/Narraitor/pull/2342), for [#2330](https://github.com/jerseycheese/Narraitor/issues/2330)).
- A tab that missed a newer save can no longer write its old copy over it. It stops saving and asks for a reload ([#2345](https://github.com/jerseycheese/Narraitor/pull/2345), for [#2343](https://github.com/jerseycheese/Narraitor/issues/2343)).
- A save that aborts at commit now raises the storage warning instead of counting as written ([#2347](https://github.com/jerseycheese/Narraitor/pull/2347), for [#2344](https://github.com/jerseycheese/Narraitor/issues/2344)).
- "Start New Session" works while a story is on screen ([#2349](https://github.com/jerseycheese/Narraitor/pull/2349), for [#2348](https://github.com/jerseycheese/Narraitor/issues/2348)), and reloading afterwards keeps that new story and its inventory ([#2327](https://github.com/jerseycheese/Narraitor/pull/2327), for [#2326](https://github.com/jerseycheese/Narraitor/issues/2326)).
- Returning to a character resumes the story played last ([#2332](https://github.com/jerseycheese/Narraitor/pull/2332), for [#2331](https://github.com/jerseycheese/Narraitor/issues/2331)).
- Pressing Play on another world leaves the active session alone ([#2346](https://github.com/jerseycheese/Narraitor/pull/2346), for [#2341](https://github.com/jerseycheese/Narraitor/issues/2341)).
- Reloading on "Story Complete" keeps the ending on screen ([#2356](https://github.com/jerseycheese/Narraitor/pull/2356), for [#2355](https://github.com/jerseycheese/Narraitor/issues/2355)).
- A reload between a passage and its choices now generates the missing choices ([#2351](https://github.com/jerseycheese/Narraitor/pull/2351), for [#2350](https://github.com/jerseycheese/Narraitor/issues/2350)).
- Clearing a world setting, or setting it to 0, no longer makes later backups impossible to restore. Files already exported that way import with default values ([#2354](https://github.com/jerseycheese/Narraitor/pull/2354), for [#2353](https://github.com/jerseycheese/Narraitor/issues/2353)).
- Deleting a character removes its story, journal and session from exports ([#2329](https://github.com/jerseycheese/Narraitor/pull/2329), for [#2328](https://github.com/jerseycheese/Narraitor/issues/2328)). Deleting a character or world also removes its saved choices from the browser ([#2357](https://github.com/jerseycheese/Narraitor/pull/2357), for [#2352](https://github.com/jerseycheese/Narraitor/issues/2352)).
- `next` moves to 15.5.29 to clear three advisories ([#2340](https://github.com/jerseycheese/Narraitor/pull/2340), for [#2338](https://github.com/jerseycheese/Narraitor/issues/2338)).
- The domain glossary is now `GLOSSARY.md`, and the README drops the game link ([#2337](https://github.com/jerseycheese/Narraitor/pull/2337), [#2325](https://github.com/jerseycheese/Narraitor/pull/2325)). Neither changes the app.

**Known incomplete**

- A Gemini provider that was already saved keeps its saved model, so one saved on `gemini-2.5-flash` is still subject to Google's reroute.
- The live contract test wasn't run against the new default, so no real call to `gemini-3.6-flash` backs this release.
- Choices left over from deletes made before this release stay in the browser.
- Chapters, scene state and the thread-ledger ending gate remain switched off.

**What's next**

- v1 takes bug fixes only. Chapters won't be switched on ([#2265](https://github.com/jerseycheese/Narraitor/issues/2265)).

---

## v1.13.1 - 2026-11-02

v1.13.1 fixes a player's report: after ending a story, New Story could load forever, and one character's story could leak into another's in the same world. It also fixes the lethal-draft check and the session-break turn count, and clears new security advisories in dependencies. The chapter work from the v1.14 milestone is in this tag but stays switched off.

**What's in this release**

- New Story after an ending starts a new story instead of reopening the one that just ended. A player already stuck on that loading screen gets a new story the next time they open the game ([#2321](https://github.com/jerseycheese/Narraitor/pull/2321), for [#2312](https://github.com/jerseycheese/Narraitor/issues/2312)).
- A character only gets another character's story in their prompts when the two stories actually crossed. Before this, unrelated characters in a world shared their latest lines, and a line like "You collapse, mortally wounded" read as if it had happened to the new character ([#2321](https://github.com/jerseycheese/Narraitor/pull/2321), for [#2312](https://github.com/jerseycheese/Narraitor/issues/2312)).
- The lethal-draft check now catches session endings, which it was missing because it read the wrong field. The item-use repair sees the same scene as the first attempt, and if the repair call fails, the turn falls back to local item prose instead of rolling back ([#2323](https://github.com/jerseycheese/Narraitor/pull/2323), for [#2305](https://github.com/jerseycheese/Narraitor/issues/2305)).
- The session-break prompt counts each answered turn once ([#2295](https://github.com/jerseycheese/Narraitor/pull/2295), for [#2240](https://github.com/jerseycheese/Narraitor/issues/2240)).
- Dependency updates clear production audit advisories: `next` 15.5.28, `sharp` 0.35.5, and `source-map-js` 1.2.2 ([#2310](https://github.com/jerseycheese/Narraitor/pull/2310)), plus `@google/genai` 2.32, which removes zod 3 from the production tree ([#2322](https://github.com/jerseycheese/Narraitor/pull/2322)).
- Chapter groundwork ships behind the default-off `CHAPTERS` flag ([#2298](https://github.com/jerseycheese/Narraitor/pull/2298), for [#2292](https://github.com/jerseycheese/Narraitor/issues/2292); [#2297](https://github.com/jerseycheese/Narraitor/pull/2297), for [#2293](https://github.com/jerseycheese/Narraitor/issues/2293)). One part runs with the flag off: lore usage totals are now recorded in production and saved in the browser, ready for chapter carryover.
- Unused helpers and redundant tests are gone ([#2296](https://github.com/jerseycheese/Narraitor/pull/2296)), and new worktrees link the main checkout's `node_modules` ([#2311](https://github.com/jerseycheese/Narraitor/pull/2311)). Neither changes anything for players.

**Known incomplete**

- A stuck player whose tab was killed still sees the Welcome back dialog saying their story was kept safe, on top of the new opening. That story was already cleared by New Story, and both buttons land in the new story.
- Chapters stay off until the re-measure runs ([#2265](https://github.com/jerseycheese/Narraitor/issues/2265)), and `promoteChapterLore` has no production caller ([#2304](https://github.com/jerseycheese/Narraitor/issues/2304)).
- Image generation remains Gemini-only. Scene state and the thread-ledger ending gate remain switched off.

**What's next**

- v1.14: 10-turn chapters that hand off through a recap ([#2265](https://github.com/jerseycheese/Narraitor/issues/2265)).

---

## v1.13.0 - 2026-10-04

v1.13 makes DeepSeek flash through OpenRouter the recommended text model and removes the silent server-key fallback. It fixes ending and world image requests that carried megabytes of artwork, resolves fresh session hangs after an ending, keeps passages over 1,000 characters from losing their middle so mid-passage scene changes reach the choices, fixes provider hydration state persistence, adds hydration guards to the development harness, and makes provider setup clearer about the separate Save step. Narrative-cohesion work stays paused.

**What's in this release**

- Ending requests omit world images, character portraits, and journal illustrations without changing the saved artwork ([#2272](https://github.com/jerseycheese/Narraitor/pull/2272), for [#2253](https://github.com/jerseycheese/Narraitor/issues/2253)).
- Missing player credentials no longer substitute the server's Gemini key. Ending, summary, and checkpoint requests return provider-setup guidance. Checkpoints record the actual selected model, and narrative telemetry reports an unknown model honestly. OpenRouter leads the preset list with DeepSeek flash recommended ([#2271](https://github.com/jerseycheese/Narraitor/pull/2271), for [#2258](https://github.com/jerseycheese/Narraitor/issues/2258)).
- A successful connection test tells players to save the provider. Cancel, in-app links, and browser unload warn before discarding an entered key, and saving clears that warning ([#2270](https://github.com/jerseycheese/Narraitor/pull/2270), for [#2256](https://github.com/jerseycheese/Narraitor/issues/2256)).
- Provider list hydration is decoupled from store persistence to prevent failed reads from overwriting saved credentials, with hydration status surfaced via a dedicated client hook ([#2273](https://github.com/jerseycheese/Narraitor/pull/2273), for [#2255](https://github.com/jerseycheese/Narraitor/issues/2255)).
- The development game-session harness waits for world and character store hydration before seeding test data ([#2283](https://github.com/jerseycheese/Narraitor/pull/2283), for [#2214](https://github.com/jerseycheese/Narraitor/issues/2214)).
- On viewports narrower than 640px, the HUD toolbar wraps cleanly below the character pill instead of overlapping it ([#2282](https://github.com/jerseycheese/Narraitor/pull/2282), for [#2215](https://github.com/jerseycheese/Narraitor/issues/2215)).
- Passages over 1,000 characters no longer lose their middle in choice prompt templates, so a scene change mid-passage reaches the choices ([#2287](https://github.com/jerseycheese/Narraitor/pull/2287), for [#2266](https://github.com/jerseycheese/Narraitor/issues/2266)).
- World image regeneration requests omit the current world image from the payload to avoid payload-size limits ([#2285](https://github.com/jerseycheese/Narraitor/pull/2285), for [#2279](https://github.com/jerseycheese/Narraitor/issues/2279)).
- Starting a new story with an ended character retires the old save and begins with an empty inventory, starting a fresh session without hanging on the loading screen ([#2288](https://github.com/jerseycheese/Narraitor/pull/2288), for [#2254](https://github.com/jerseycheese/Narraitor/issues/2254)).
- The client AI proxy and per-attempt timeouts use provider-neutral names (`ClientAIClient` and `AI_ATTEMPT_TIMEOUT_MS`) across the request budget and client wrappers ([#2289](https://github.com/jerseycheese/Narraitor/pull/2289), for [#2258](https://github.com/jerseycheese/Narraitor/issues/2258)).

**Known incomplete**

- Provider setup's discard guard does not intercept browser history navigation (back/forward buttons) ([#2256](https://github.com/jerseycheese/Narraitor/issues/2256)).
- Provider-neutral leftovers from [#2258](https://github.com/jerseycheese/Narraitor/issues/2258) (content-filter parity and model-id validation) are tracked in [#2291](https://github.com/jerseycheese/Narraitor/issues/2291).
- Image generation remains Gemini-only. Scene state and the thread-ledger ending gate remain switched off.

**What's next**

- v1.14: 10-turn chapters that hand off through a recap ([#2265](https://github.com/jerseycheese/Narraitor/issues/2265)).

---

## v1.12.0 - 2026-10-03

v1.12 made non-Gemini providers work properly, then answered the question v1.11 left open. With those fixes in, DeepSeek flash via OpenRouter beat the old control in every ten-turn block across six runs. That closes the narrative-cohesion arc for now: the model was one lever, and the next one is product shape, which is tracked for v1.14. The release covers 4 commits since [v1.11.0](https://github.com/jerseycheese/Narraitor/releases/tag/v1.11.0).

**What's in this release**

Providers:

- Provider model lists load live from the provider instead of a hardcoded list, and provider setup was reworked around that ([#2264](https://github.com/jerseycheese/Narraitor/pull/2264), for [#2249](https://github.com/jerseycheese/Narraitor/issues/2249)).
- OpenRouter's reasoning policy is configured per model, and the app handles a thinking model that uses up its whole token budget ([#2262](https://github.com/jerseycheese/Narraitor/pull/2262), for [#2251](https://github.com/jerseycheese/Narraitor/issues/2251)).
- Model aliases with a leading `~` are accepted, and setup validates the same way generation does ([#2261](https://github.com/jerseycheese/Narraitor/pull/2261), for [#2252](https://github.com/jerseycheese/Narraitor/issues/2252)).

Play:

- The fatal-decision cooldown now covers deaths the narrator writes, not just the ones a choice triggers ([#2263](https://github.com/jerseycheese/Narraitor/pull/2263), for [#2250](https://github.com/jerseycheese/Narraitor/issues/2250)).

Measured:

- DeepSeek flash re-measure, n=3 per arm, blind-judged: 30-turn blocks 3.48 / 3.95 / 3.38 against the control's 2.86 / 2.43 / 2.50, and 10-turn runs averaging 3.52. Result: SHIP ([#2257](https://github.com/jerseycheese/Narraitor/issues/2257)).

**Known incomplete**

- The app still defaults to Gemini, and a request with no player key quietly falls back to the server's Gemini model ([#2258](https://github.com/jerseycheese/Narraitor/issues/2258)).
- Choices can describe the previous scene after the prose moves on ([#2266](https://github.com/jerseycheese/Narraitor/issues/2266)).
- Late-turn quality still varies a lot from run to run.

**What's next**

- v1.13: make DeepSeek flash the recommended default, clear out the Gemini-only assumptions, and fix the stale choices.
- v1.14: 10-turn chapters that hand off through a recap ([#2265](https://github.com/jerseycheese/Narraitor/issues/2265)). A hand-run test scored 3.62, with all three runs judged real continuations.

---

## v1.11.0 - 2026-10-01

v1.11 built the scene-state mechanism meant to keep long stories coherent: the turn resolver now records who's in the scene, where it is, and which beats have happened, and a stall-breaker forces the story forward. The re-measure didn't clear the bar, so all of it ships switched off. What's live is one game-session controller instead of two, and a set of wizard and play-screen fixes. The release covers 16 commits since [v1.10.0](https://github.com/jerseycheese/Narraitor/releases/tag/v1.10.0).

**What's in this release**

Play and game session:

- The game session runs one NarrativeController, with turn state held in the store instead of seven component-level copies ([#2239](https://github.com/jerseycheese/Narraitor/pull/2239), for [#2232](https://github.com/jerseycheese/Narraitor/issues/2232)).
- The loading skeleton's header stays inside its loading shell ([#2231](https://github.com/jerseycheese/Narraitor/pull/2231)).
- Fixes from the browser-QA walkthrough: wizard, loading state, a modal, and the recovery notification ([#2226](https://github.com/jerseycheese/Narraitor/pull/2226)).

Wizards:

- The world wizard keeps its review state when you go Back, the clear-draft dialog says what it does, it enforces one limit instead of two, and creation failures now show up ([#2246](https://github.com/jerseycheese/Narraitor/pull/2246)).
- The character wizard and the character editor follow the same skill rules ([#2245](https://github.com/jerseycheese/Narraitor/pull/2245)).
- Edits to an AI suggestion are checked against the point pool ([#2229](https://github.com/jerseycheese/Narraitor/pull/2229), for [#2216](https://github.com/jerseycheese/Narraitor/issues/2216)).

Shipped but off:

- Scene state: the model, store and prompt snapshot ([#2241](https://github.com/jerseycheese/Narraitor/pull/2241)), presence and recorded location ([#2242](https://github.com/jerseycheese/Narraitor/pull/2242)), and the beat ledger plus stall-breaker ([#2248](https://github.com/jerseycheese/Narraitor/pull/2248)). Behind `SCENE_STATE`, off.
- The ending offer reads the thread ledger instead of the last six major-event labels ([#2230](https://github.com/jerseycheese/Narraitor/pull/2230), for [#2204](https://github.com/jerseycheese/Narraitor/issues/2204)). Behind `ENDING_GATE_THREAD_LEDGER`, off.

Other:

- The landing page's showcase exchange and dividers are modernised ([#2209](https://github.com/jerseycheese/Narraitor/pull/2209)).
- A standalone seed script for visual QA on dynamic routes ([#2219](https://github.com/jerseycheese/Narraitor/pull/2219)), the backlog-routing adapter and playtest-finding template ([#2207](https://github.com/jerseycheese/Narraitor/pull/2207), [#2208](https://github.com/jerseycheese/Narraitor/pull/2208)), a docs catch-up to v1.10 ([#2212](https://github.com/jerseycheese/Narraitor/pull/2212)), and an unused tone-settings prop removed ([#2247](https://github.com/jerseycheese/Narraitor/pull/2247)).

**Known incomplete**

The scene-state re-measure ([#2205](https://github.com/jerseycheese/Narraitor/issues/2205)) came back HOLD. Blocks 2 and 3 averaged 2.32 against a 3.0 bar, and a flag-off control on the same commit scored 2.43, so the flags added nothing. The model reported scene exits and entries zero times in 58 turns, and the stall-breaker never fired. The epic ([#2203](https://github.com/jerseycheese/Narraitor/issues/2203)) is parked with its code behind the off flag.

The single-controller change ([#2239](https://github.com/jerseycheese/Narraitor/pull/2239)) hasn't had its own playtest. The 2026-10-01 model-test runs ran on `develop` with it in place and didn't show anything that pointed at it, which is indirect evidence only.

Known bugs from those runs, still open: the ending request returns 413 ([#2253](https://github.com/jerseycheese/Narraitor/issues/2253)), starting fresh after an ended session hangs ([#2254](https://github.com/jerseycheese/Narraitor/issues/2254)), and narrator-written deaths skip the fatal cooldown ([#2250](https://github.com/jerseycheese/Narraitor/issues/2250)).

**What's next**

Four arcs of prompt and metadata work have now failed the same way, so [v1.12](https://github.com/jerseycheese/Narraitor/milestone/13) changes lever. A model test on 2026-10-01 found DeepSeek flash scored 4.14 in turns 1-10 against the default's 2.86 ([#1818](https://github.com/jerseycheese/Narraitor/issues/1818)). v1.12 makes OpenRouter models work without workarounds ([#2252](https://github.com/jerseycheese/Narraitor/issues/2252), [#2251](https://github.com/jerseycheese/Narraitor/issues/2251), [#2249](https://github.com/jerseycheese/Narraitor/issues/2249)), fixes the death cooldown ([#2250](https://github.com/jerseycheese/Narraitor/issues/2250)), then re-measures at n=3 and tests 10-turn episodes ([#2257](https://github.com/jerseycheese/Narraitor/issues/2257)).

---

## v1.10.0 - 2026-09-27

v1.10 fixes what the September playtest round ([#1818](https://github.com/jerseycheese/Narraitor/issues/1818)) broke in the play loop: a session that locked on turn 1, a death that hung on "Writing your story...", failures with no retry, and prompt text leaking into the story. It also clears a set of wizard bugs. The milestone closes 11 issues, plus [#2172](https://github.com/jerseycheese/Narraitor/issues/2172) closed as a duplicate, across 21 commits since [v1.9.0](https://github.com/jerseycheese/Narraitor/releases/tag/v1.9.0).

**What's in this release**

Play-loop fixes from the September round:

- A new session no longer locks on turn 1 until the page is reloaded. The game session now takes the session ID the store creates, and starting fresh creates a new ID instead of reusing the old one ([#2167](https://github.com/jerseycheese/Narraitor/issues/2167)).
- When a turn ends in death, play moves to the ending screen. Before, the ending finished in the background while the screen stayed on "Writing your story..." ([#2168](https://github.com/jerseycheese/Narraitor/issues/2168)).
- A generation failure with an error message the app doesn't recognise now offers a retry instead of ending the story ([#2169](https://github.com/jerseycheese/Narraitor/issues/2169)).
- Response metadata and prompt text no longer get saved into the story. The parser had been cutting flattened content at the last quote mark in the response ([#2170](https://github.com/jerseycheese/Narraitor/issues/2170)).
- A new session's first prompts only use that session's decisions, not decisions from other sessions in the same world ([#2180](https://github.com/jerseycheese/Narraitor/issues/2180)).
- While an ending offer is showing, the choice list stays hidden until you pick Continue Playing ([#2175](https://github.com/jerseycheese/Narraitor/issues/2175)).
- The fallback ending's sentence about the character's legacy reads correctly ([#2176](https://github.com/jerseycheese/Narraitor/issues/2176)).
- The story-thread extractor can now get the output it asks for, up to the server's 4096-token ceiling. The narrative route had been capping it at 2048, which cut off its JSON, so threads never resolved ([#2185](https://github.com/jerseycheese/Narraitor/pull/2185), for [#2179](https://github.com/jerseycheese/Narraitor/issues/2179)). See Known incomplete.

Wizards and screens:

- Typing in World Creation's Description field no longer triggers a React update-depth loop, and the duplicate auto-save write behind it is gone ([#2174](https://github.com/jerseycheese/Narraitor/issues/2174)).
- A wizard field's "required" error shows only after you've touched that field ([#2178](https://github.com/jerseycheese/Narraitor/issues/2178)).
- The world and character wizards share one auto-save hook, `useDraftAutoSave`, instead of two ([#2158](https://github.com/jerseycheese/Narraitor/issues/2158)).
- The character wizard's portrait step sends the player's provider key like every other generation call ([#2195](https://github.com/jerseycheese/Narraitor/pull/2195)).
- The sticky header and the scene-status rail are opaque now, so scrolled content no longer shows through ([#2173](https://github.com/jerseycheese/Narraitor/issues/2173)).
- On long descriptions, the skill-card toggle stays on the card instead of wrapping below it ([#2177](https://github.com/jerseycheese/Narraitor/issues/2177)).
- The provider setup wizard follows the v1.8 design rules ([#2171](https://github.com/jerseycheese/Narraitor/issues/2171)).

Saves:

- The auto-save service's extra snapshots are gone, since store persistence already covers them. The save indicator now reflects whether storage is actually working ([#2191](https://github.com/jerseycheese/Narraitor/issues/2191)).

Providers, tests and code health:

- A native Claude adapter, built against the Messages API, is in the codebase but turned off. Its preset ships unavailable until it's been checked against a live key ([#2165](https://github.com/jerseycheese/Narraitor/pull/2165), for [#894](https://github.com/jerseycheese/Narraitor/issues/894)). A follow-up folded its client into the shared OpenAI-compatible client ([#2199](https://github.com/jerseycheese/Narraitor/pull/2199)).
- The Jest stack is on 30.2 ([#797](https://github.com/jerseycheese/Narraitor/issues/797)).
- Code-health sweep fixes: the five copies of the response parser's unescape chain are now one helper, which fixes a decode-order bug ([#2187](https://github.com/jerseycheese/Narraitor/issues/2187)), plus two smaller cleanups ([#2110](https://github.com/jerseycheese/Narraitor/issues/2110), [#2111](https://github.com/jerseycheese/Narraitor/issues/2111)).
- The test audit now flags over-mocking and untested seams ([#2127](https://github.com/jerseycheese/Narraitor/pull/2127)).

**Known incomplete**

This release fixes the bugs from the September round, not its main finding. In four of five runs, the story still fell apart between turns 15 and 25: people who left came back, events replayed, and nothing broke a stall. That's v1.11's job.

The extractor fix ([#2179](https://github.com/jerseycheese/Narraitor/issues/2179)) passes its tests but hasn't been checked in a live session past 15 turns yet. 4096 is the server's ceiling, not a budget anyone measured, so a long thread list could still get cut off.

The Claude preset stays off, and [#894](https://github.com/jerseycheese/Narraitor/issues/894) stays open for the live check and a decision on image generation. No visual spec yet captures content scrolled under the sticky bars fixed in [#2173](https://github.com/jerseycheese/Narraitor/issues/2173). The rest of the code-health sweep in [#2187](https://github.com/jerseycheese/Narraitor/issues/2187) is still open, including the `unknown` character-draft payload behind 12 casts.

**What's next**

[v1.11](https://github.com/jerseycheese/Narraitor/milestone/12) goes after the round's main finding with a mechanism, not prompt wording. The turn resolver will own who's in the scene, where it is, and which beats have happened, and a stall-breaker will force the story forward ([#2203](https://github.com/jerseycheese/Narraitor/issues/2203)). The ending offer will read the thread ledger instead of event labels that are set on almost every turn ([#2204](https://github.com/jerseycheese/Narraitor/issues/2204)). A repeat of the 5-run round decides whether it ships ([#2205](https://github.com/jerseycheese/Narraitor/issues/2205)). The bar is blocks 2 and 3 averaging at least 3.0 on Crystal Lake cautious play.

---

## v1.9.0 - 2026-09-24

v1.9 runs the page-by-page pass v1.8's foundations were built for: wizards, lists, detail pages, edit pages, dashboard, journal and ending, settings and providers, and the public pages, each carrying its own dark and mobile baselines. The milestone closes 8 issues across 33 commits since [v1.8.0](https://github.com/jerseycheese/Narraitor/releases/tag/v1.8.0).

**What's in this release**

The page-by-page pass:

- World and character creation are one wizard shape instead of two, and the wizard shell handles both ([#2088](https://github.com/jerseycheese/Narraitor/issues/2088)).
- The worlds and characters lists were redesigned, with clearer empty states and card actions ([#2089](https://github.com/jerseycheese/Narraitor/issues/2089)).
- World and character detail pages became open sections instead of tabs ([#2090](https://github.com/jerseycheese/Narraitor/issues/2090)).
- World and character edit pages picked up the same rules ([#2091](https://github.com/jerseycheese/Narraitor/issues/2091)).
- The dashboard is aligned with the Mechanical Manuscript system ([#2092](https://github.com/jerseycheese/Narraitor/issues/2092)).
- The journal and ending screen match the same rules ([#2093](https://github.com/jerseycheese/Narraitor/issues/2093)).
- Settings and the providers page got their first real pass ([#2094](https://github.com/jerseycheese/Narraitor/issues/2094)).
- The landing, about, FAQ, and legal pages picked up dark and mobile baselines ([#2095](https://github.com/jerseycheese/Narraitor/issues/2095)).

Polish that followed each page:

- World art now prints in ink, except on the world detail page ([#2125](https://github.com/jerseycheese/Narraitor/issues/2125)). Detail surfaces also picked up tipped-in colour plates ([#2124](https://github.com/jerseycheese/Narraitor/issues/2124)).
- List pages got a contrast and empty-state pass ([#2122](https://github.com/jerseycheese/Narraitor/issues/2122)), world card actions became more deliberate with less redundant metadata ([#2126](https://github.com/jerseycheese/Narraitor/issues/2126)), and a nested `<main>` landmark on the worlds list was fixed for screen readers ([#2128](https://github.com/jerseycheese/Narraitor/issues/2128)).
- The journal nav's end padding follows the gutter ladder now ([#2141](https://github.com/jerseycheese/Narraitor/issues/2141)), and the dashboard's continue card uses "session" consistently instead of mixing terms ([#2118](https://github.com/jerseycheese/Narraitor/issues/2118)).
- Mobile manuscript drawers got an opaque surface and backdrop, so content behind them no longer shows through ([#2154](https://github.com/jerseycheese/Narraitor/issues/2154)).

Narrative and state fixes:

- World costs and lore mentions are recorded correctly on the resolver path, and segment debug info that had gone missing is back ([#2116](https://github.com/jerseycheese/Narraitor/issues/2116)).
- Stale pacing metrics and a dead session-pacing API were root-fixed rather than patched ([#2147](https://github.com/jerseycheese/Narraitor/pull/2147)).
- The persist migrate contract now says what it actually does, and unreachable side-effect tails were dropped from the narrative generator ([#2114](https://github.com/jerseycheese/Narraitor/issues/2114)).

Plain language:

- A pass over player-facing copy and the remaining plain-language sweep findings both landed ([#2109](https://github.com/jerseycheese/Narraitor/issues/2109)).

Code health and test infrastructure:

- Two weekly code-health sweeps resolved their findings ([#2108](https://github.com/jerseycheese/Narraitor/issues/2108), [#2159](https://github.com/jerseycheese/Narraitor/issues/2159)).
- New coverage: automated accessibility checks, Storybook regression guards for badges, swatches, and the toast decorator, an opt-in live game-loop contract tier, and quarantine assertions for unattested speakers in the narrative resolver ([#2023](https://github.com/jerseycheese/Narraitor/issues/2023), [#1389](https://github.com/jerseycheese/Narraitor/issues/1389)).
- The visual suite's main-pages spec was split by page group for faster, more isolated runs, and ending-screen fallback and image-generation baselines were added.
- Visual fixture media is now local art instead of a third-party dependency.

**Known incomplete**

There's still no static guard for the border-nesting rule from v1.8 — it depends on too much context to lint, so review and screenshots remain the only enforcement. The play screen and flow changes stayed out of scope, as planned.

**What's next**

No v1.10 milestone is set yet. A native-SDK Claude provider ([#894](https://github.com/jerseycheese/Narraitor/issues/894)) and merging the wizard auto-save hooks ([#2158](https://github.com/jerseycheese/Narraitor/issues/2158)) are queued next. The Jest 30 upgrade ([#797](https://github.com/jerseycheese/Narraitor/issues/797)) goes ahead of the `@google/genai` 1.x bump ([#794](https://github.com/jerseycheese/Narraitor/issues/794)) so the two lockfile-touching changes don't land in flight together. Verifying the remaining OpenAI-compatible provider presets ([#1800](https://github.com/jerseycheese/Narraitor/issues/1800)) waits on buying provider keys, and the weekly comment-sweep issue ([#2112](https://github.com/jerseycheese/Narraitor/issues/2112)) stays open until its two carved-out findings land.

---

## v1.8.0 - 2026-09-14

v1.8 is a design release with no gameplay changes. It sets the shared visual rules that keep the app from looking generated: one filled button per screen, one set of font roles, labels only on data, no border inside a border, and a single decorative mark. The milestone closes 7 issues, plus [#2099](https://github.com/jerseycheese/Narraitor/issues/2099) fixed along the way, across 8 commits since [v1.7.0](https://github.com/jerseycheese/Narraitor/releases/tag/v1.7.0), two of which are docs.

**What's in this release**

The foundation rules:

- Each screen has one filled button, in ink blue. The header, mobile drawer and breadcrumbs use outline buttons, per-card actions use secondary, and green now means something finished rather than "go". A `lint:ds-canon` check in CI fails when a green button is labelled with a task verb like Play, Continue, Start or Create ([#2083](https://github.com/jerseycheese/Narraitor/issues/2083)).
- Font roles match the landing page. Page titles are upright Newsreader, section headings are DM Sans semibold, story prose stays Newsreader, and Fira Code is kept for data values. Sixteen italic heading rules went upright, and a static test fails if `font-style: italic` comes back on a heading selector ([#2084](https://github.com/jerseycheese/Narraitor/issues/2084)).
- Uppercase mono eyebrow labels now only label data. Dashboard card titles, character card headings and wizard step titles are regular section headings, with the "• Step" and "• Character" prefixes removed ([#2085](https://github.com/jerseycheese/Narraitor/issues/2085)).
- No bordered element sits inside another bordered element. The wizards, world and character detail pages, and the ending screen group their inner content with spacing, a dotted rule or a tint instead ([#2086](https://github.com/jerseycheese/Narraitor/issues/2086)).
- The drafting-mark family is down to two marks: a dotted rule under each section heading, and corner brackets on cards that have no border of their own. Registration crosses, dimension ticks and brackets on bordered sections are gone ([#2087](https://github.com/jerseycheese/Narraitor/issues/2087)).

Fixes:

- The characters page no longer shows Create Character and Generate Character twice when the roster is empty. It had been rendering the toolbar and the empty state at the same time ([#2099](https://github.com/jerseycheese/Narraitor/issues/2099)).
- Five small visual bugs: the journal badge and date running together, the ending screen placeholder touching its link, wizard help text outsizing its label, "Pg" instead of "PG" in the content rating dropdown, and "Make Active" wrapping onto two lines ([#2082](https://github.com/jerseycheese/Narraitor/issues/2082)).

Docs and tooling:

- `DESIGN.md` and the Storybook foundation showcase now match the new rules, including the Don'ts list ([#2104](https://github.com/jerseycheese/Narraitor/pull/2104)).
- The impeccable design-review plugin moved to 4.3.1, and PRODUCT.md was refreshed for it ([#2081](https://github.com/jerseycheese/Narraitor/issues/2081)).

**Known incomplete**

The rules are in, but no page has had its own design pass yet, and the play screen was out of scope. There's no static guard for the nesting rule because it depends too much on context to lint, so review and screenshots are the only thing enforcing it. Before-and-after screenshots in light and dark are attached to the font, eyebrow, nesting and drafting-mark PRs, but not to [#2097](https://github.com/jerseycheese/Narraitor/pull/2097) or [#2098](https://github.com/jerseycheese/Narraitor/pull/2098).

The world creation screenshot in the README predates this release and still shows the italic headings and nested borders. It should be retaken after the wizard pass in v1.9 rather than twice.

**What's next**

[v1.9](https://github.com/jerseycheese/Narraitor/milestone/10) runs page-by-page design passes on top of these foundations: creation wizards ([#2088](https://github.com/jerseycheese/Narraitor/issues/2088)), lists, detail pages, edit pages, dashboard, journal and ending, settings and providers, and a light check of the public pages. Each pass adds dark and mobile baselines. Flow changes and the play screen stay out.

---

## v1.7.0 - 2026-09-10

v1.7 closes the loop the [#1818](https://github.com/jerseycheese/Narraitor/issues/1818) playtest campaign left open. A world cost now lands on the decision that caused it, so losing something reads as a consequence of what the player chose instead of a fee charged on the next turn. The milestone closes 4 issues across 6 commits since [v1.6.0](https://github.com/jerseycheese/Narraitor/releases/tag/v1.6.0), two of which are docs.

**What's in this release**

The world answers back:

- World costs are charged to the decisions that incur them. The cost extraction now sees the choice the player made and how it resolved, marks each cost that choice caused, and records the decision id on the segment, where later prompts and the journal can read it. In a live paired evaluation, risky choices had their cost attributed in 3 of 3 cases and safe choices drew no attributed cost in 3 of 3. It ships on by default, and `NEXT_PUBLIC_FEATURE_DECISION_ATTRIBUTED_WORLD_COSTS=false` is the kill switch ([#2020](https://github.com/jerseycheese/Narraitor/issues/2020)).
- Choices without alignment metadata get a real category. They used to default to `neutral` and stay there. The decision is still recorded as `neutral` straight away so the turn never waits, then a background call classifies the choice text as diplomatic, aggressive, stealthy, helpful, selfish or neutral and updates the record ([#666](https://github.com/jerseycheese/Narraitor/issues/666)).

Long sessions:

- Once the story passes seven segments, older ones collapse behind a "Show earlier story" control. A milestone toast marks every five story beats, and a dismissible prompt offers a natural stopping point every 15 minutes ([#805](https://github.com/jerseycheese/Narraitor/issues/805)).

Fixes and docs:

- The world and character creation tours no longer undo a manual Next or Back click. The step-sync effect from [#2037](https://github.com/jerseycheese/Narraitor/issues/2037) now moves the wizard only when the tour's own step changes ([#2069](https://github.com/jerseycheese/Narraitor/issues/2069)).
- README rewritten for a developer audience, with three current screenshots ([#2073](https://github.com/jerseycheese/Narraitor/pull/2073)).
- PRODUCT.md rewritten against the tree, and seven pre-DS3 screenshots deleted ([#2074](https://github.com/jerseycheese/Narraitor/pull/2074)).

**Known incomplete**

The evaluation behind [#2020](https://github.com/jerseycheese/Narraitor/issues/2020) is thin: three paired cases, 12 calls, single turns in two worlds. That cleared the ship rule its eval log committed to up front, but it isn't a read across a whole session. A 30-turn playtest with the flag on is what would catch attribution drifting as a session wears on, and that hasn't run yet.

**What's next**

No v1.8 milestone is set yet. The top of the backlog is [#487](https://github.com/jerseycheese/Narraitor/issues/487), the long-deferred call on adopting the Vercel AI SDK or keeping the hand-rolled provider layer, which is answerable now that three providers run through it. Behind it is [#2000](https://github.com/jerseycheese/Narraitor/issues/2000): four stores carry a comment saying a version bump clears old saved data, while the code preserves it.

---

## v1.6.0 - 2026-09-10

v1.5 catalogued what the new-player path gets wrong. v1.6 fixes it. The milestone closes 12 issues from the [#2022](https://github.com/jerseycheese/Narraitor/issues/2022) discovery sweep across 14 commits since [v1.5.0](https://github.com/jerseycheese/Narraitor/releases/tag/v1.5.0), and picks up a production bug that turned out to break every dynamic route in the app.

**What's in this release**

The production fix comes first, because it is the one players actually hit:

- Every dynamic `[id]` route rendered the client error boundary in production. World detail, world edit, world play, character detail and character edit all showed "Something Went Wrong" instead of the page. The cause was a module-scope `fs.readFileSync` of `public/` in `opengraph-image.tsx`: static routes prerender on the build worker where `public/` is on disk, but on-demand routes evaluate that module inside the serverless function, where it is not. The logo is now inlined as a data URI, so module evaluation never touches the filesystem ([#2062](https://github.com/jerseycheese/Narraitor/issues/2062)).

The new-player path, from the [#2022](https://github.com/jerseycheese/Narraitor/issues/2022) sweep:

- World creation no longer loses everything typed when the page reloads. Drafts auto-save and offer recovery on return ([#2034](https://github.com/jerseycheese/Narraitor/issues/2034)).
- The character creation tutorial shows all five of its steps rather than one. Wizard steps advance on Joyride's Next, and the tour now requires full completion before onboarding retires ([#2037](https://github.com/jerseycheese/Narraitor/issues/2037)).
- The tutorial spotlight highlights the field it describes instead of the section header above it ([#2040](https://github.com/jerseycheese/Narraitor/issues/2040)).
- Portrait failures show plain language with an actionable next step, not the raw server error string ([#2042](https://github.com/jerseycheese/Narraitor/issues/2042)).
- First load respects a dark-mode machine. An unchosen color scheme defaults to the system preference rather than pinning light ([#2045](https://github.com/jerseycheese/Narraitor/issues/2045)).
- The bring-your-own-key requirement is disclosed inside the world creation wizard, not only at the bottom of the landing page ([#2044](https://github.com/jerseycheese/Narraitor/issues/2044)).
- Dialog panels use an opaque surface token. They had been rendering 20% transparent with no backdrop blur ([#2039](https://github.com/jerseycheese/Narraitor/issues/2039)).
- The character recovery dialog's warning icon renders at its intended size instead of 438px ([#2038](https://github.com/jerseycheese/Narraitor/issues/2038)).
- `generated-world-data` was read but never written. The dead handoff is gone and CLAUDE.md no longer documents it ([#2043](https://github.com/jerseycheese/Narraitor/issues/2043)).

Security and CI:

- Cleared a critical unauthenticated Next.js RCE and a high-severity libheif issue in `sharp`. Both advisories had gone red on `develop` and on every open PR. Next.js moves within the 15.5 line and the existing `sharp` override rises to 0.35.4, so no major-version bump was needed ([#2066](https://github.com/jerseycheese/Narraitor/issues/2066)).
- The CI security scan gained an advisory full-dependency audit alongside the gating production one ([#2061](https://github.com/jerseycheese/Narraitor/pull/2061)).
- `seedTestData` no longer re-triggers the world-creation tour. Its runtime setState path seeded `worldCreation.lastStep: 6` while two other paths in the same file used `999`, so the tour relaunched after seeding and dragged the wizard back to step 0 mid-test ([#2067](https://github.com/jerseycheese/Narraitor/issues/2067)).
- The test config ignores `.claude/worktrees/` rather than a path where worktrees have never lived, which removes roughly forty duplicate-mock warnings from the head of every local run ([#2025](https://github.com/jerseycheese/Narraitor/issues/2025)).

**Known incomplete**

Three of the twelve milestone issues ([#2035](https://github.com/jerseycheese/Narraitor/issues/2035), [#2036](https://github.com/jerseycheese/Narraitor/issues/2036), [#2041](https://github.com/jerseycheese/Narraitor/issues/2041)) landed early and already shipped in v1.5. They count toward the milestone but are not new here.

One live regression came out of this release's own tutorial work. The world-creation tour reverts a manual "Next" click: the step-sync effect added in [#2037](https://github.com/jerseycheese/Narraitor/issues/2037) fires whenever the wizard diverges from the tour's step index, including when the player caused that divergence by moving ahead, and it can only pull the wizard back toward the tour. Filed as [#2069](https://github.com/jerseycheese/Narraitor/issues/2069) and carried into v1.7.

**What's next**

- Milestone v1.7, "the world answers back". The [#1818](https://github.com/jerseycheese/Narraitor/issues/1818) playtest campaign found the engine to be purely reactive, and most of that campaign has since shipped. What remains is the link between a decision and its consequence: charging world costs to the decisions that incur them ([#2020](https://github.com/jerseycheese/Narraitor/issues/2020)), giving choices without explicit alignment metadata a real category ([#666](https://github.com/jerseycheese/Narraitor/issues/666)), and adding session-level pacing for long sessions ([#805](https://github.com/jerseycheese/Narraitor/issues/805)), plus the [#2069](https://github.com/jerseycheese/Narraitor/issues/2069) carry-in.

---

## v1.5.0 - 2026-09-07

Where earlier releases built out capabilities and continuity guards on faith and live matrices, v1.5 makes the core game loop observable to automated tests and opens the UX backlog with an empirical discovery sweep over the new-player path. The v1.5 milestone closes 6 issues across 12 commits since [v1.4.0](https://github.com/jerseycheese/narraitor/releases/tag/v1.4.0), with no known-incomplete tail — unfinished work drops directly to v1.6.

**What's in this release**

- Route-tier automated tests for the core game loop. No automated test had ever executed `POST()` on the game-loop API routes (`narrative/generate`, `narrative/choices`, `narrative/ending`, `narrative/summarize`, `generate-world`, `generate-character`). They now have route-tier tests covering body validation, client dispatch, NDJSON streaming, and error mapping at the real boundary rather than assuming client mocks cover them ([#1995](https://github.com/jerseycheese/Narraitor/issues/1995)). The summarize tests immediately caught and fixed a live defect where shifted indices dumped the model's raw output into the journal.
- All non-loop API routes tested. The remaining untested API routes (`ai/analyze-world`, `inventory/check-similarity`, `narrative/validate-event-significance`, `generate-item-image`, `debug`, and `telemetry/error`) now have route tests, including strict payload validation and sanitization on `telemetry/error` ([#2027](https://github.com/jerseycheese/Narraitor/issues/2027)).
- Unreachable code pruned and rate limiter tested. The dead image-deletion path (`/api/delete-image` and `fileStorage.ts`) left over from pre-1.0 disk uploads was removed entirely, while the active rate limiter gained tests proving it fires at `maxRequests`, resets on expiry, and clears identifiers ([#1996](https://github.com/jerseycheese/Narraitor/issues/1996)).
- Test audit wired into CI. `scripts/audit-tests.mjs` now runs in CI on every PR to surface hollow or mock-only tests, and Jest rules for unasserted, disabled, or commented-out tests were elevated from warnings to errors ([#1997](https://github.com/jerseycheese/Narraitor/issues/1997)). Name-mismatched cases in `turnResolver` and `narrativeGenerator` now prove the asynchronous pipeline and skill gating they claim to observe.
- Visual regression CI accurately named. Renamed the CI check from "E2E Tests" to "Visual Regression", pruned dead references to nonexistent theme specs, and deleted dead global setup files ([#2004](https://github.com/jerseycheese/Narraitor/issues/2004)).
- Normalized world-cost conditions into stable state labels. Character conditions inflicted by world costs now normalize into stable state labels and keys (`normalizeCondition`), deduplicating escalating injury descriptions into coherent state records rather than accumulating repetitive prose strings ([#2019](https://github.com/jerseycheese/Narraitor/issues/2019)).
- Clean 412 status for keyless AI requests. Missing provider keys now return HTTP 412 Precondition Failed instead of 500, preventing false-positive client error telemetry reports when a player has not configured a key yet ([#2028](https://github.com/jerseycheese/Narraitor/issues/2028)).
- Explicit key descriptors reach Gemini client. `createDefaultGeminiClient` now allows explicit keyed descriptors to bypass the test runner's mock branch, making live-key integration test paths possible ([#2024](https://github.com/jerseycheese/Narraitor/issues/2024)).
- Opened the UX backlog. Ran a bounded discovery pass over the complete new-player path (landing, provider setup, world creation, character creation, and first session turns) with live Gemini, filing 12 concrete player-friction issues and seeding the v1.6 milestone ([#2022](https://github.com/jerseycheese/Narraitor/issues/2022)).
- First UX discovery fixes landed early:
  - Fixed accessible names for all 12 skill toggle buttons in character creation so screen readers announce the skill name instead of just "Not Selected" ([#2041](https://github.com/jerseycheese/Narraitor/issues/2041)).
  - Omitted large world images from portrait generation payloads to prevent HTTP 413 Payload Too Large errors ([#2036](https://github.com/jerseycheese/Narraitor/issues/2036)).
  - Fixed character creation "Recover Progress" dialog so saved drafts actually repopulate the wizard state when restored ([#2035](https://github.com/jerseycheese/Narraitor/issues/2035)).

**Known incomplete**

None. Per the milestone charter ("No known-incomplete tail - unfinished work drops to v1.6"), v1.5 has no lingering incomplete commitments in its scope. The open issues discovered during [#2022](https://github.com/jerseycheese/Narraitor/issues/2022) belong to the v1.6 player-experience milestone (milestone #7). A live-key contract tier for the game-loop routes ([#2023](https://github.com/jerseycheese/Narraitor/issues/2023)) and worktree mock warning cleanup ([#2025](https://github.com/jerseycheese/Narraitor/issues/2025)) remain tracked on the general backlog.

**What's next**

- Milestone v1.6: The player-experience milestone addressing the new-player journey friction cataloged in [#2022](https://github.com/jerseycheese/Narraitor/issues/2022) (landing page BYO-key clarity [#2044](https://github.com/jerseycheese/Narraitor/issues/2044), dark-mode detection [#2045](https://github.com/jerseycheese/Narraitor/issues/2045), character creation tutorial flow [#2037](https://github.com/jerseycheese/Narraitor/issues/2037), world creation drafts [#2034](https://github.com/jerseycheese/Narraitor/issues/2034), UI styling/dialog polish [#2038](https://github.com/jerseycheese/Narraitor/issues/2038), [#2039](https://github.com/jerseycheese/Narraitor/issues/2039), [#2040](https://github.com/jerseycheese/Narraitor/issues/2040), [#2042](https://github.com/jerseycheese/Narraitor/issues/2042)).
- Live-key contract test tier for on-demand validation of real provider streams ([#2023](https://github.com/jerseycheese/Narraitor/issues/2023)).

---

## v1.4.0 - 2026-09-05

The theme is the world cashing its checks. v1.3 taught the story to remember what it said; v1.4 makes those facts settle before the next choice and forces off-stage pressure to actually arrive. The v1.4 milestone closes 13 issues across 29 commits since [v1.3.0](https://github.com/jerseycheese/narraitor/releases/tag/v1.3.0), including the bounded TurnResolver work that was briefly split into v1.5 and folded back because it is the mechanism that completes this release.

**What's in this release**

- Turns settle before the next choice reads them. `TurnResolver` serializes generation per session, commits the segment, awaits inventory, condition, world-thread and fatal-outcome reconciliation, and returns one frozen snapshot. A partial reconciliation leaves the prose visible but blocks the next choice instead of presenting stale state as settled. Item use now goes through the same lock and consumes the selected item exactly once, while choice generation consumes the returned snapshot rather than rereading whichever store revision happens to be live ([#1983](https://github.com/jerseycheese/narraitor/issues/1983), [#1985](https://github.com/jerseycheese/narraitor/issues/1985), [#1986](https://github.com/jerseycheese/narraitor/issues/1986)).
- The world clock can finish what it starts. Fired threads count their own strikes and arm a conclusion after three instead of re-announcing themselves forever ([#1889](https://github.com/jerseycheese/narraitor/issues/1889)). An overdue deadline or exhausted fired thread now forces a real scene transition, and the next turn's context begins on the far side of that cut ([#1872](https://github.com/jerseycheese/narraitor/issues/1872)). The focused live matrix passed all declared gates in two worlds: 12 of 12 boundary turns moved forward or concluded the matter, 10 resolved it, and neither follow-up fell back into the old scene.
- Arrived threats can take something the game actually records. `WORLD_COST` is on by default after the matched TurnResolver matrix cleared the held threshold in both worlds: Harrowgate moved from 0 to 4 recorded cost turns per 30, and Crystal Lake from 1 to 10. The treatment sessions also wrote nine durable character conditions where the controls wrote none ([#1882](https://github.com/jerseycheese/narraitor/issues/1882)).
- Delivered commitments reach the choices that follow them. The next decision reads the settled commitment revision, and stale business is not re-offered as if delivery never happened ([#1963](https://github.com/jerseycheese/narraitor/issues/1963)).
- Endings read the session in the right order and account for the other threads it opened, not only the fatal one in front of them. That behavior was measured live before shipping ([#1974](https://github.com/jerseycheese/narraitor/issues/1974), [#1966](https://github.com/jerseycheese/narraitor/issues/1966), [#1975](https://github.com/jerseycheese/narraitor/issues/1975)).
- The engine is less willing to invent a private conversation. Natural first-name references now resolve to the right NPC, and a denial only suppresses an alleged exchange when it sits beside that claim, so one refusal elsewhere in the response cannot hide a different invented conversation ([#1857](https://github.com/jerseycheese/narraitor/issues/1857), [#1967](https://github.com/jerseycheese/narraitor/issues/1967)).
- A malformed dotted-key metadata dump no longer replaces the narrative passage on a consequential turn; the parser recovers the prose before the content gate sees it ([#1965](https://github.com/jerseycheese/narraitor/issues/1965)).
- Alongside the milestone, the shared AI route boundary now measures real request bytes, applies rate limiting once, clamps provider token overrides, keeps raw provider bodies out of logs, and enforces a bounded response. Storage fallback errors also reach the player instead of living only in a log, and coverage now includes untested files behind a threshold ratchet ([#1998](https://github.com/jerseycheese/narraitor/issues/1998), [#1999](https://github.com/jerseycheese/narraitor/issues/1999), [#1994](https://github.com/jerseycheese/narraitor/issues/1994)).

**Known incomplete**

World costs are durable now, but their state model is still rough. Conditions can arrive as accumulating prose fragments rather than one stable condition developing ([#2019](https://github.com/jerseycheese/Narraitor/issues/2019)), and the measured losses come from the world's side of the table rather than being causally linked to the decision that exposed the player to them ([#2020](https://github.com/jerseycheese/Narraitor/issues/2020)). The strongest treatment arm ran 30 turns, so whether the gain holds through a 45-turn session is still untested.

The green automated suite still does not execute the provider-backed narrative generation path. Route validation and error mapping for the core game loop remain a high-priority test gap ([#1995](https://github.com/jerseycheese/Narraitor/issues/1995), under [#2005](https://github.com/jerseycheese/Narraitor/issues/2005)). This release's AI claims come from the recorded live matrices, not from pretending the unit or Playwright layers cover Gemini.

The broader playtest campaign stays open ([#1818](https://github.com/jerseycheese/Narraitor/issues/1818)). v1.4 closes the specific settlement and world-movement failures it measured; it is not a blanket claim that every long story now holds engagement past turn ten. The milestone charter also named a UX slate, but no evidence-backed UX slate was filed or shipped, so this is an engine and reliability release.

One persistence question from the release audit remains unresolved: four store version bumps say they clear incompatible saved data while their migration functions preserve it ([#2000](https://github.com/jerseycheese/Narraitor/issues/2000)). No v1.4 store-shape migration depends on that behavior, but the next real persisted-shape change should settle it first.

**What's next**

- Close the test-confidence gap at the real game-loop routes, starting with narrative generation and choices ([#1995](https://github.com/jerseycheese/Narraitor/issues/1995), [#2005](https://github.com/jerseycheese/Narraitor/issues/2005)).
- Give world costs stable condition identities and a durable link back to the decisions that incurred them ([#2019](https://github.com/jerseycheese/Narraitor/issues/2019), [#2020](https://github.com/jerseycheese/Narraitor/issues/2020)).
- Run a fresh prioritization pass before naming another product milestone, including the UX discovery that v1.4's original charter named but never defined.

---

## v1.3.0 - 2026-08-26

The theme is the story staying true to itself. Every prior release added a capability; this one went looking for the specific ways a 20-30 turn session quietly stops matching what it already told the player, and closed what it found one measured fix at a time. The v1.3 milestone closed 9 issues across 77 commits since [v1.2.0](https://github.com/jerseycheese/narraitor/releases/tag/v1.2.0), all of it fed by the live-playtest campaign tracked in [#1818](https://github.com/jerseycheese/narraitor/issues/1818).

**What's in this release**

- The engine no longer confirms a conversation that never happened. Ask an NPC to repeat something they supposedly told you in private off-page, and the story denies the false premise instead of inventing content to match it ([#1857](https://github.com/jerseycheese/narraitor/issues/1857), guard measured live this release - see Known incomplete).
- Two continuity guardrails, both measured against live Gemini rather than shipped on faith. Contradicting an established fact mid-session dropped to 30 of 30 clean turns in one measured run and 11 of 12 in a second ([#1831](https://github.com/jerseycheese/narraitor/issues/1831)). Choices that cast the player as the counterparty to their own settled business - re-offering something already delivered - measured 4 hits to 0 across 105 options per arm ([#1830](https://github.com/jerseycheese/narraitor/issues/1830)).
- A guard against a specific invention: an NPC naming a fact about the player's own family (a grandparent's name, a detail off the character sheet that was never entered) and the story's memory writing it down as canon for the rest of the session ([#1926](https://github.com/jerseycheese/narraitor/issues/1926)), the fix that came out of a 13-round investigation into character-sheet facts never reaching the prose ([#1828](https://github.com/jerseycheese/narraitor/issues/1828)).
- A failed skill check costs something more often now, instead of quietly undoing the attempt. A 30-turn session that scored 13 of 18 failures as "nothing happened" - the world not moving for ten straight turns - was the original evidence; a fuller 54-turn measurement cut that to 4 of 11, still short of the milestone's bar (see Known incomplete) ([#1821](https://github.com/jerseycheese/narraitor/issues/1821)).
- Cautious play stops looping. A session could run nine turns of pure clue-following - find a trace, follow it, find the next one - with no setback and no NPC ever entering the scene ([#1680](https://github.com/jerseycheese/narraitor/issues/1680)).
- A typed custom action now renders as written. It used to get lowercased and forced behind a fixed "You choose to" prefix, breaking every custom turn's consequence card on sentences that didn't start that way ([#1832](https://github.com/jerseycheese/narraitor/issues/1832)).
- The world clock ships on by default: a ledger of open threads now feeds the scene prompt, so an off-screen actor can advance, a threat can close in, or a deadline can tick on a turn the player isn't touching that thread. What makes a thread open, overdue, or resolved was settled as a design spike first ([#1835](https://github.com/jerseycheese/narraitor/issues/1835)), then measured live and turned on ([#1822](https://github.com/jerseycheese/narraitor/issues/1822)).

**Known incomplete**

The failed-check cost fix ([#1821](https://github.com/jerseycheese/narraitor/issues/1821)) measured improved but not reliable: a fuller 54-turn run still saw 4 of 11 failure turns read as nothing happening, below the milestone's 80% bar. The residual shape is mostly a "listen and hear nothing" turn, plus a tag-carryover bug that reapplies the failure block to the turn right after a failure.

The unrecorded-exchange guard ([#1857](https://github.com/jerseycheese/narraitor/issues/1857)) held on both baits tried in this release's smoke test - a precise one naming an NPC's full name got a clean, in-character denial. But the smoke also found the detector only matches an NPC's complete stored name, so a player using just a first name (the phrasing anyone would actually type) can point the guard at the wrong character or miss the claim entirely ([#1967](https://github.com/jerseycheese/narraitor/issues/1967)).

The world clock's ledger and orchestration are live, but a thread coming due and resolving on its own is not: advancing a thread can degrade into re-announcing it instead of it arriving ([#1872](https://github.com/jerseycheese/narraitor/issues/1872)), and a fired thread's strike counter rides an extraction path that never arms its own exit ([#1889](https://github.com/jerseycheese/narraitor/issues/1889)).

World cost - making an arrived threat actually take something from the player - stays off. Round 13 measured 2 of 30 turns crossing the trigger threshold of 3, so it's still not pulling its weight live ([#1882](https://github.com/jerseycheese/narraitor/issues/1882)).

Not everything measured came back a win, and this release says so rather than burying it. The fix for skewed alignment scoring (lawful/neutral/chaotic landing on 29 of 30 turns) measured *worse* than the baseline it was meant to improve on - 83.3% dominant-outcome ordering against a 70.0% baseline - and got closed not-planned rather than shipped on a technicality ([#1829](https://github.com/jerseycheese/narraitor/issues/1829)). Prompt-side reordering is a dead lever for that specific problem.

Two smaller gaps came out of this release's own smoke test, filed rather than fixed mid-check: a raw-metadata parsing defect that put technical text where narrative prose should be, on the single most consequential turn of a session ([#1965](https://github.com/jerseycheese/narraitor/issues/1965)), and endings that resolve the thread they're pointed at while staying silent on other threads the same session built, sometimes filling the gap with invented lore ([#1966](https://github.com/jerseycheese/narraitor/issues/1966)).

Delivered commitments (a promise an NPC makes and later keeps) are tracked and guarded in the prose, but the guard never reaches the choices a player is offered - a stale promise can still get re-offered as an option even though the narration itself won't repeat it ([#1963](https://github.com/jerseycheese/narraitor/issues/1963)).

**What's next**

- The two residual gaps from this release's evidence: the commitments-in-choices gap ([#1963](https://github.com/jerseycheese/narraitor/issues/1963)) and the guard name-matching gap ([#1967](https://github.com/jerseycheese/narraitor/issues/1967)).
- The world clock ships live; making threads actually come due rather than re-announce themselves is next ([#1872](https://github.com/jerseycheese/narraitor/issues/1872), [#1889](https://github.com/jerseycheese/narraitor/issues/1889)).
- The unrecorded-exchange guard shipped and is now measured; whether it holds under a real evaluation matrix rather than one release smoke is still open ([#1857](https://github.com/jerseycheese/narraitor/issues/1857) stays tracked).
- The UX side of the backlog has almost nothing filed against it - 62 open issues and effectively none of them about the experience rather than the engine. That needs its own pass before it can become schedulable work.

---

## v1.2.0 - 2026-08-16

Every version up to now ran on one provider, so Google alone set the product's quality ceiling. That already bit twice, once when Gemini 2.5 Pro left the free tier and again when `gemini-2.5-flash-image` got a shutdown date. Four providers work now, one of them a model you host yourself, and turn-level analytics finally say whether anyone plays past the first turn. The v1.2 milestone closed 13 issues across 45 commits since [v1.1.0](https://github.com/jerseycheese/narraitor/releases/tag/v1.1.0).

**What's in this release**

- Multi-provider AI, the MVP slice of epic [#878](https://github.com/jerseycheese/narraitor/issues/878). A provider abstraction that splits the old request module into a generic core and per-provider adapters ([#890](https://github.com/jerseycheese/narraitor/issues/890)), a generic OpenAI-compatible provider with presets ([#895](https://github.com/jerseycheese/narraitor/issues/895)), and Ollama for anyone who would rather not pay for a key at all ([#896](https://github.com/jerseycheese/narraitor/issues/896)). Gemini, OpenAI and OpenRouter are each verified against a live key; Ollama is verified against a real self-hosted server.
- Two provider bugs that only a second provider could expose. Picking a model in the config screen did nothing, since every turn ran on `gemini-2.5-flash` regardless ([#1745](https://github.com/jerseycheese/narraitor/issues/1745)), and context budgeting counted Gemini tokens, which is the wrong number for anyone else ([#1746](https://github.com/jerseycheese/narraitor/issues/1746)). A spike settled whether Gemini could run through its own compatibility endpoint ([#1749](https://github.com/jerseycheese/narraitor/issues/1749)).
- The image model on a clock. `gemini-2.5-flash-image` shuts down on 2026-10-02, and it sat under every image route ([#1776](https://github.com/jerseycheese/narraitor/issues/1776)).
- Turn-level analytics, so play depth is measurable rather than inferred from page entry ([#1747](https://github.com/jerseycheese/narraitor/issues/1747)). Still cookieless, still no personal data.
- The DS3 bug tail from v1.1: four undefined CSS custom properties that were silently dropping their declarations ([#1731](https://github.com/jerseycheese/narraitor/issues/1731)), two labels on accent bands failing WCAG AA ([#1732](https://github.com/jerseycheese/narraitor/issues/1732)), and plain links taking the browser's default focus ring ([#1735](https://github.com/jerseycheese/narraitor/issues/1735)).
- Copy that had quietly stopped being true. The landing page and FAQ still said a Gemini key was required ([#1814](https://github.com/jerseycheese/narraitor/issues/1814)), and nothing said that prompts reach the provider by way of our own server ([#1815](https://github.com/jerseycheese/narraitor/issues/1815)). A mock was also answering real image requests on a non-Gemini provider, which nothing rendered and so nobody noticed ([#1812](https://github.com/jerseycheese/narraitor/issues/1812)).
- Alongside the milestone: the play surface stopped jumping every turn and stopped clipping on a 375px phone ([#1750](https://github.com/jerseycheese/narraitor/issues/1750), [#1751](https://github.com/jerseycheese/narraitor/issues/1751)), the five image routes consolidated onto one fallback helper ([#1753](https://github.com/jerseycheese/narraitor/issues/1753)), devtools moved onto the real API wrappers instead of raw fetch ([#1755](https://github.com/jerseycheese/narraitor/issues/1755)), and two visual baselines that had baked in a failed thumbnail load got fixed ([#1742](https://github.com/jerseycheese/narraitor/issues/1742), [#1775](https://github.com/jerseycheese/narraitor/issues/1775)).

**Known incomplete**

Five presets ship disabled. Deepseek, Mistral, Together, Groq and Perplexity are listed but not selectable, because `available: true` here means somebody ran a real streamed turn through it ([#1800](https://github.com/jerseycheese/narraitor/issues/1800)).

Images stay Gemini-only, so world and ending images don't generate on another provider. What's new is that the UI says why instead of showing an empty frame ([#897](https://github.com/jerseycheese/narraitor/issues/897), [#898](https://github.com/jerseycheese/narraitor/issues/898)).

Ollama needs a public address. The version people asked for, a model on your own laptop with no tunnel, isn't buildable the way a turn routes: it goes through a Narraitor route on Vercel, which can't reach `localhost` on someone's machine. That needs a second generation path in the browser ([#1811](https://github.com/jerseycheese/narraitor/issues/1811)). A Claude native SDK ([#894](https://github.com/jerseycheese/narraitor/issues/894)) stays parked while the generic path already covers it.

**What's next**

- Verify the remaining five presets ([#1800](https://github.com/jerseycheese/narraitor/issues/1800)), which is the last unticked item in the multi-provider MVP.
- Decide the accounts-and-server-persistence question rather than drifting into it ([#1744](https://github.com/jerseycheese/narraitor/issues/1744)). Everything is browser-local today, and that's a choice worth making on purpose.
- Commercialization ([#495](https://github.com/jerseycheese/narraitor/issues/495)) stays parked until the free game is solid.

---

## v1.1.0 - 2026-08-10

Where v1.0 got the loop working end to end, v1.1 is the pass that makes it look and feel like it's supposed to. The bolder DS3 redesign — real accent, a louder dot grid, drafting marks, a named type scale, a brand/product surface split — lands in full, plus the two accessibility gaps and the error-reporting gap named as known-incomplete in the v1.0 notes. The v1.1 milestone closed 16 issues; this tag also carries a batch of unmilestoned play-loop and UI work that shipped alongside it.

**What's in this release**

- Bolder DS3, all the way through — epic [#1543](https://github.com/jerseycheese/narraitor/issues/1543). A deeper ink-blue accent and a louder dot grid ([#1621](https://github.com/jerseycheese/narraitor/issues/1621)), a five-mark drafting-marks family at one weight ([#1617](https://github.com/jerseycheese/narraitor/issues/1617)), a real named type scale with the highest-traffic sizes migrated onto it ([#1622](https://github.com/jerseycheese/narraitor/issues/1622)), a brand-vs-product surface split so marketing pages read differently from the app ([#1623](https://github.com/jerseycheese/narraitor/issues/1623)), room for generated art in list-view cards ([#1625](https://github.com/jerseycheese/narraitor/issues/1625)), and a real page grid with defined widths, columns, and gutters ([#1677](https://github.com/jerseycheese/narraitor/issues/1677)). DESIGN.md got rewritten with the real values instead of DS1's leftover numbers ([#1626](https://github.com/jerseycheese/narraitor/issues/1626)).
- Two accessibility gaps named in the v1.0 notes are closed: full keyboard control with visible focus indicators ([#276](https://github.com/jerseycheese/narraitor/issues/276)), and touch targets floored at 44px app-wide, including small buttons that were only tall enough, not wide enough ([#1477](https://github.com/jerseycheese/narraitor/issues/1477)). `prefers-reduced-motion` is now honored across the app ([#1678](https://github.com/jerseycheese/narraitor/issues/1678)).
- Client-side error reporting exists now — production failures are visible instead of silent ([#1641](https://github.com/jerseycheese/narraitor/issues/1641)), the third gap named in the v1.0 notes.
- The critical bug from the milestone: cautious play could loop on clue-following indefinitely instead of escalating ([#1680](https://github.com/jerseycheese/narraitor/issues/1680)).
- Two story-loop improvements: narrative segment length now actually scales with decision weight instead of being wired to a dead 3-5 sentence template ([#1585](https://github.com/jerseycheese/narraitor/issues/1585)), and prose that reused the same phrases turn after turn now gets flagged and varied ([#1681](https://github.com/jerseycheese/narraitor/issues/1681)).
- Alongside the milestone: narrative prose streams in progressively instead of popping in after generation, portrait creation got preset avatars and image upload, journal entries got a table view, and skill inference now reads what a choice says rather than where it sits in the list.

**Known incomplete**

Multi-provider AI support ([#878](https://github.com/jerseycheese/narraitor/issues/878)) stays out — Gemini via BYO-key is still the only path. Platform and dependency upgrades ([#1368](https://github.com/jerseycheese/narraitor/issues/1368)) and visual-regression/test infrastructure work ([#1369](https://github.com/jerseycheese/narraitor/issues/1369)) don't need a release gate and stay on their own tracks. General polish batches ([#1475](https://github.com/jerseycheese/narraitor/issues/1475), [#1494](https://github.com/jerseycheese/narraitor/issues/1494)) and monetization ([#495](https://github.com/jerseycheese/narraitor/issues/495)) are deliberately out of scope for this tag.

**What's next**

- The free-to-play core keeps getting harder to argue with before anything commercial gets scoped: platform upgrades ([#1368](https://github.com/jerseycheese/narraitor/issues/1368)) and whatever the next visual-identity or play-loop pass turns up. Commercialization ([#495](https://github.com/jerseycheese/narraitor/issues/495)) stays parked until the free game is solid.

---

## v1.0.0 - 2026-08-04

This is 1.0, and what makes it 1.0 is that the whole loop holds together now: describe a world, create a character who fits it, play a story that responds to what you choose, and reach an ending that reads like an ending. Narraitor started from wanting tabletop RPG sessions without coordinating four schedules, and this is the first tag where a stranger can open the app and get that without a walkthrough. The v1.0 milestone closed 60 issues across 554 commits since [v0.5.0](https://github.com/jerseycheese/narraitor/releases/tag/v0.5.0-design-system), most of them about making pieces that already existed work together in someone else's browser.

**What's in this release**

- Bring your own key. Generation runs on a Google Gemini key entered once under Settings, then Providers. It's encrypted in the browser and sent per request, so there's no server-held key, no account, and no sign-up ([#891](https://github.com/jerseycheese/narraitor/issues/891), [#892](https://github.com/jerseycheese/narraitor/issues/892), [#893](https://github.com/jerseycheese/narraitor/issues/893)).
- A public front door: a landing page ([#1365](https://github.com/jerseycheese/narraitor/issues/1365)), an About page with copy that says what this actually is rather than describing a generic storyteller chatbot ([#1421](https://github.com/jerseycheese/narraitor/issues/1421)), a privacy note and terms ([#1366](https://github.com/jerseycheese/narraitor/issues/1366)), cookieless funnel analytics ([#1367](https://github.com/jerseycheese/narraitor/issues/1367)), and share metadata so a pasted link previews properly ([#1636](https://github.com/jerseycheese/narraitor/issues/1636)).
- One design system. DS1, DS2, and DS3 collapsed down to DS3 alone under [ADR-013](https://github.com/jerseycheese/narraitor/pull/1526), which supersedes ADR-011. Light and dark is the only switch left. The legacy shadcn token layer went with it ([#1527](https://github.com/jerseycheese/narraitor/pull/1527)), theme selectors got flattened ([#1546](https://github.com/jerseycheese/narraitor/issues/1546)), and the app shell collapsed to a single chrome ([#1655](https://github.com/jerseycheese/narraitor/issues/1655)).
- Storybook is the single canon surface ([#1488](https://github.com/jerseycheese/narraitor/issues/1488), [ADR-012](https://github.com/jerseycheese/narraitor/issues/1484)). The old `/dev/design-system` living style guide is retired, and the stories run backend-free on MSW plus store decorators.
- The play loop got the attention it needed: inventory with generated item images, lore dedup that catches role aliases, decisions weighted Minor / Major / Critical with alignment and trust tracking, story summaries that stop retrying forever ([#1575](https://github.com/jerseycheese/narraitor/issues/1575)), epilogues that close a story instead of teasing another one ([#1578](https://github.com/jerseycheese/narraitor/issues/1578), [#1605](https://github.com/jerseycheese/narraitor/pull/1605)), lethality rebalanced so one bad roll doesn't end a run ([#1426](https://github.com/jerseycheese/narraitor/issues/1426)), and generation failures that surface instead of hanging the session ([#1429](https://github.com/jerseycheese/narraitor/issues/1429), [#1478](https://github.com/jerseycheese/narraitor/issues/1478)).
- Less surface to maintain. The world and character template systems came out entirely ([#1454](https://github.com/jerseycheese/narraitor/issues/1454), [#1455](https://github.com/jerseycheese/narraitor/issues/1455)), archetype generation went with them, and knip, skott, and a CSS audit now run in CI so dead code doesn't pile up quietly.
- Two QA passes fed the punch lists in [#1423](https://github.com/jerseycheese/narraitor/issues/1423)-[#1438](https://github.com/jerseycheese/narraitor/issues/1438) and [#1574](https://github.com/jerseycheese/narraitor/issues/1574)-[#1590](https://github.com/jerseycheese/narraitor/issues/1590), every one of which closed before this tag.

The last four issues ahead of the tag were about docs rather than code: a README rewrite that had been advertising a template system which no longer exists ([#1637](https://github.com/jerseycheese/narraitor/issues/1637)), a correctness sweep across `public_docs` ([#1638](https://github.com/jerseycheese/narraitor/issues/1638)), an archive pass over stale branches and dead config ([#1639](https://github.com/jerseycheese/narraitor/issues/1639)), and the share metadata above. The release tracking issues are [#1320](https://github.com/jerseycheese/narraitor/issues/1320) and [#1417](https://github.com/jerseycheese/narraitor/issues/1417).

**Known incomplete**

The bolder DS3 redesign is deferred to v1.1. What ships here is DS3 as it landed during the collapse, which is coherent but deliberately restrained. Epic [#1543](https://github.com/jerseycheese/narraitor/issues/1543) and its children cover the real accent treatment, the dot grid, a proper type scale, drafting marks, and the brand-versus-product surface split. DESIGN.md still carries type-scale numbers from the old DS1, which [#1626](https://github.com/jerseycheese/narraitor/issues/1626) fixes once that work lands.

Two accessibility gaps are worth naming up front. Full keyboard control with visible focus indicators is [#276](https://github.com/jerseycheese/narraitor/issues/276), and touch targets under the 44px WCAG 2.5.5 threshold are [#1477](https://github.com/jerseycheese/narraitor/issues/1477). Both are open, both are real, and both are deferred to v1.1.

There's no client-side error reporting, so a production failure in someone else's browser is invisible from here ([#1641](https://github.com/jerseycheese/narraitor/issues/1641)). Vercel Analytics is wired up for the launch funnel only and doesn't capture errors. That was a deliberate call for 1.0, not an oversight.

**What's next**

- `v1.1` - the bolder DS3 work from [#1543](https://github.com/jerseycheese/narraitor/issues/1543), plus the two deferred accessibility items ([#276](https://github.com/jerseycheese/narraitor/issues/276), [#1477](https://github.com/jerseycheese/narraitor/issues/1477)) and error reporting ([#1641](https://github.com/jerseycheese/narraitor/issues/1641)).

---

## v0.5.0-design-system — 2026-05-11

This is where the multi-theme design system migration goes public. Phases 0-2 of the Mechanical Manuscript redesign are in — the umbrella epic is [#1020](https://github.com/jerseycheese/narraitor/issues/1020), which closed yesterday once the last gate items merged. Token-level theming ships here; the structural differentiation piece between themes is what v0.6.0 picks up.

**What's in this release**

- Three switchable design systems — DS1 (sharp/archival), DS2 (warm/literary), DS3 (mechanical/manuscript) — each with light and dark mode. Theme choice persists across sessions.
- Full token migration: hardcoded colors, spacing, typography, and shadows in TSX/CSS replaced with design tokens. Tailwind dependency removed entirely ([#1086](https://github.com/jerseycheese/narraitor/pull/1097)).
- Per-theme token files (`src/lib/theme/themes/ds{1,2,3}.css`) plus `ThemeProvider`, `useTheme()` hook, and a wired-up Storybook theme switcher.
- Game session redesign: manuscript overlay styling, per-theme game-session layout, narrative streaming stability (CLS < 0.10 sign-off), marginalia term definition system, progressive disclosure behind feature flags.
- Non-game-session surfaces brought into the system: home, worlds list, world detail/edit, characters list, character detail/edit, journal, settings, dev tooling.
- Cross-theme audit pass and follow-on cleanup — wizard layouts, form wrappers, collapsible toggles, journal panes, classless buttons all resolved across DS1/DS2/DS3.
- [DESIGN.md](DESIGN.md) at the repo root as the canonical AI-readable summary of the system. Canon order pinned: showcase pages > Storybook > app code.
- [ADR-011](public_docs/architecture/ADR-011-three-design-systems.md) documenting the three-design-systems decision and the structural-differentiation roadmap.
- Release model itself ([#1170](https://github.com/jerseycheese/narraitor/pull/1210)): `main` is release-only, `develop` is rolling, branch protection rebuilt accordingly.

The headline integration PR is [#1081](https://github.com/jerseycheese/narraitor/pull/1081). The last two gate items — GuidedFirstTimeExperience wizard styling ([#1199](https://github.com/jerseycheese/narraitor/issues/1199)) and worlds journal DS treatment ([#1159](https://github.com/jerseycheese/narraitor/issues/1159)) — closed together via [#1200](https://github.com/jerseycheese/narraitor/pull/1200), which is what cleared the way for this release.

**Known incomplete**

DS1, DS2, and DS3 currently differ at the token layer — color, font, shadow — but share the same component layouts. The structural differentiation pass (distinct spacing scales, shape vocabularies, density per theme) is tracked in epic [#1165](https://github.com/jerseycheese/narraitor/issues/1165) with children [#1163](https://github.com/jerseycheese/narraitor/issues/1163), [#1166](https://github.com/jerseycheese/narraitor/issues/1166), [#1167](https://github.com/jerseycheese/narraitor/issues/1167), [#1168](https://github.com/jerseycheese/narraitor/issues/1168), [#1169](https://github.com/jerseycheese/narraitor/issues/1169), and lands in v0.6.0. That's the work that turns the three themes from a palette swap into three genuinely distinct points of view.

A handful of low-priority polish items are still open and don't block the release — world card placeholder images going white in dark mode ([#1113](https://github.com/jerseycheese/narraitor/issues/1113)), range sliders and checkboxes missing aria-labels ([#1118](https://github.com/jerseycheese/narraitor/issues/1118)), and a cosmetic field-concatenation bug on review/journal screens ([#1205](https://github.com/jerseycheese/narraitor/issues/1205)). AI-inferred skill checks ([#918](https://github.com/jerseycheese/narraitor/issues/918), with [#1207](https://github.com/jerseycheese/narraitor/issues/1207) as related context) is still on the queue, separate from this slice of work.

**What's next**

- `v0.6.0-theme-differentiation` — the structural differentiation work from [#1165](https://github.com/jerseycheese/narraitor/issues/1165) and its children, picking up where this release leaves off.

---

## v0.4.0-pre-design-system — 2026-05-10

This is the baseline tag, cut right before the multi-theme design system migration lands publicly. The idea is to give anyone who's pinned to a SHA today a stable point they can keep using while the design work plays out on `develop`.

**What's in this release**

- World creation wizard with AI-assisted attributes and skills
- Character creation, journal, and the AI-driven narrative engine (Gemini-backed, all calls routed server-side)
- IndexedDB persistence so sessions survive a refresh
- Three template worlds out of the box: Western, Sitcom, Adventure
- Secure API key handling and per-IP rate limiting (#478)

**Known incomplete**

The design system migration is mid-flight on `develop`. Phases 0–2 already merged via #1081, the structural differentiation piece is tracked in #1165, and #1020 is the umbrella epic that ties the whole thing together. A few smaller items are also still open — AI-inferred skill checks (#918, with #1207 as related context) and a stale `narraitor-character-store` localStorage cleanup that hasn't gotten its own issue yet.

**What's next**

- `v0.5.0-design-system` — cuts as soon as the #1020 epic closes out, brings the multi-theme tokens public
- `v0.6.0-theme-differentiation` — structural differentiation work from #1165 follows that
