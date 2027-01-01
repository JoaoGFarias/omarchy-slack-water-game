# Slack Water

![Five players at a card table on a ferry](screenshot.png)

No-limit Texas hold'em for [Omarchy](https://omarchy.org)'s Game Vibes. A river ferry has to wait for the tide. Four passengers have cards, brass tokens and time. Win every token on the table before the water turns.

- **Two, three or five at the table.** Marsh waits for good cards. Harrow bluffs. Quay calls nearly everything. Fenn plays few hands and bets them hard.
- **Every match has a seed.** Type a word or a number on the title and those cards are dealt; leave it empty and the game makes one up. The seed is shown during the match and at its end, and written to the log.
- **Three levels.** The computer players see only what you could see from their chair, at every level.
- **A hint** (`H`) says what a careful player would do, and how often you would win.
- Six languages, keyboard, mouse, gamepad, screen readers, and controls you can change.

There is no money in it, no network, and nothing to buy.

**[Play in the browser](https://lantern-row-games.github.io/slack-water/)**, with nothing to install. It needs a keyboard, a mouse or a gamepad.

## Install

```bash
omarchy games vibes install https://github.com/lantern-row-games/omarchy-slack-water-game.git
```

Then open Game Vibes from the app launcher.

## Controls

| Key | |
| --- | --- |
| `←` `→` | choose: fold, check or call, raise |
| `↑` `↓` | change the raise |
| `Space` | do it; next hand; hurry a hand you have folded |
| `F` `C` `R` | fold, check or call, raise |
| `1` `2` `3` | raise by half the pot, the pot, everything |
| `H` | hint |
| `I` | read out where things stand |
| `Esc`, `M`, `O`, `?` | pause, sound, options, help |

On the title: `1` `2` `3` players, `←` `→` level, `T` how fast the blinds rise, `N` new match.

## More

[Story](docs/STORY.md) · [Walkthrough](docs/WALKTHROUGH.md) · [Technical notes](docs/TECHNICAL.md) · [Accessibility](ACCESSIBILITY-AUDIT.md)

`npm test`, `npm run coverage`, `npm run mutation` and `npm run browser` check it. Nothing needs installing for the first two but Node 24.

MIT. The frame it is built on comes from Omarchy: see [LICENSE-omarchy](LICENSE-omarchy).

Help is welcome, also without writing code: see [CONTRIBUTING.md](CONTRIBUTING.md).
