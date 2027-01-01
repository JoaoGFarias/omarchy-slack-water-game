# Accessibility audit: Slack Water

This is a job for a person. You do not need to know the game or its code. Work through the steps, tick the list at the end, and report what you find.

## The game

No-limit Texas hold'em against one, two or four computer players. A match with two players takes about ten minutes, and a few hands are enough for most steps. The rules are on the help page (**?**) and in the [walkthrough](docs/WALKTHROUGH.md).

## Start

Needs Omarchy. Install it with `omarchy games vibes install https://github.com/lantern-row-games/omarchy-slack-water-game.git`, then open **Slack Water** in Game Vibes. For the steps that need Chromium's own switches, open its `index.html` in Chromium.

- **Options:** press **O** on the title, pause or end screen: **Language**, **Controls**, **Movement** (As the system says, Less, Full), **Glow** (dark themes), **Sound**, **Log**. **Esc** goes back.
- **Log:** Options, **Log**, then **Show** or **Save as a file**.
- **Seed:** a field on the title. Type `audit` there, so that everyone who does this audit sees the same cards.
- A match is saved. On the title, Space goes on and N starts another.

| Key | Does |
| --- | --- |
| ← → | Choose fold, check or call, raise |
| ↑ ↓ | Change the raise |
| Space | Do it; next hand; hurry a hand you have folded |
| F / C / R | Fold; check or call; raise |
| 1 / 2 / 3 | Raise by half the pot, the pot, everything |
| H | Hint |
| I | Read out where things stand |
| Esc / P | Pause |
| ? | Help, when not playing |
| M | Sound on or off |
| Q | Back to Game Vibes, while paused |

Gamepad (Xbox names): cross or stick choose, A = do it, B = fold, X = hint, Y = raise, bumpers = half pot and pot, right trigger = everything, left trigger = read out, Start = pause. In menus A presses and B goes back.

## What to test with

- **Screen reader:** Orca (`omarchy pkg add orca`). Close all Chromium windows, start Chromium with `--force-renderer-accessibility`, open the game and run `orca`. **Orca+A** switches browse and focus mode; use focus mode if keys do not reach the game.
- **Keyboard only**, **mouse only**, and **a physical gamepad**: write down its model.
- **200% zoom:** Ctrl and +.
- **Reduced motion:** Options, Movement, Less. Also once with "As the system says" and Chromium started with `--force-prefers-reduced-motion`.
- **Themes:** a dark one, a light one, and a near-monochrome one. Reopen the game after each change.

## Steps

**1. Title, seed, help and options with the screen reader**
- **Do:** Open the game and Tab through. Choose players, level and blinds. Type a seed. Open help and options.
- **Expect:** Buttons say their state. The seed field says its name, and no letter typed there does anything else.

**2. A match by ear**
- **Do:** With Orca on, play with two players, then with five. Press I often.
- **Expect:** Your cards, the table's cards, what everyone does, the pot, the price of a call and who wins with what are all spoken.
- **Tell us:** with five players, is it too much, too fast, or too little?

**3. Pause and focus**
- **Do:** Press Esc during play, Tab through, open options, return. **Expect:** "PAUSED" is announced, nothing behind can be reached, and the way back keeps your place.

**4. A match with the keyboard only.** **Expect:** no step needs the mouse, and focus is always visible in menus.

**5. A match with a gamepad only.** **Expect:** everything but typing a seed can be done. No physical gamepad has been tried.

**6. A match with the mouse only.** **Expect:** every button is easy to hit.

**7. Contrast.** In each theme measure texts, cards, name tags and focus rings. **Expect:** text at least 4.5:1, large text and outlines 3:1.

**8. Information by colour alone.** Use the monochrome theme. **Expect:** the four suits can be told by shape, whose turn it is by the frame and the text above, and who has folded by the word.

**9. Movement.** Compare Full with Less. **Expect:** with Less, cards go straight to their places, and the water and the passengers keep still.

**10. Sound-only cues.** Mute with M. **Expect:** nothing is missed: rising blinds are also shown as text.

**11. Time limits.** Wait during your turn and after a hand. **Expect:** the game waits for as long as you like.

**12. Slips.** Try to bet everything by accident, and to fold when nothing is owed. **Expect:** the first asks again, the second tells you to check instead.

**13. Text size and 200% zoom**, also in a small window. **Expect:** nothing is cut off, and no tag covers a card.

**14. Saving.** Close the window during a hand and open it again. **Expect:** the title offers to go on, and the screen reader says so.

**15. Languages.** Go through English, Português, Español, Français, Deutsch and 简体中文. **Expect:** no English left behind, no cut-off text, a fitting voice. A native speaker, best one who plays poker, should judge the wording.

## Checklist

- [ ] 1. Title, seed, help and options with screen reader
- [ ] 2. A match by ear
- [ ] 3. Pause and focus
- [ ] 4. Keyboard only
- [ ] 5. Gamepad only
- [ ] 6. Mouse only
- [ ] 7. Contrast
- [ ] 8. No information by colour alone
- [ ] 9. Movement
- [ ] 10. No sound-only cues
- [ ] 11. Time limits
- [ ] 12. Slips
- [ ] 13. 200% zoom and text size
- [ ] 14. Saving
- [ ] 15. All six languages

## What is already covered, and what is not

**Automated checks:** every language has every text; whole matches are played to the end; a headless browser checks focus, that nothing is cut off, that name tags do not cover each other, that a pretend gamepad reaches every menu button, and that a match is kept.

**Never tested by a person:** a real screen reader, a physical gamepad, contrast in the drawn picture, the sound, and the translations (made by an AI).

**Known gaps:**
- The letters on the cards are the English ones (A K Q J) in every language.
- N on the title starts another match without asking.

## How to report a finding

One finding per issue, or one comment each on this issue:

- **Step:** number from above
- **Steps to reproduce:** what you did, starting from opening the game, and the seed
- **Expected:**
- **Actual:** (screenshot or short recording if it helps)
- **Severity:** *blocker*: someone using that method cannot start, play or finish. *major*: they can play, but miss information or need a workaround. *minor*: awkward or cosmetic.
- **Setup:** theme, language, zoom, Orca or gamepad model
- **Log:** Options, Log, Save as a file, and attach it. Read it first; it should hold no personal details.
