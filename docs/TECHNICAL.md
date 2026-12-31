# Technical notes

`src/` becomes one `index.html` (`npm run build`), the file Game Vibes opens.

| File | |
| --- | --- |
| `src/rules.js` | cards, dice, betting, pots, the computer players, saving. No drawing |
| `src/game.js` | cards, tokens, passengers, ferry, and the player's turn |
| `src/table.js` | the table, the thinking thread, and the choices on the title |
| `src/words.js` | every text in six languages |
| `src/shared/` | the same in every Game Vibes game of this family |

## Chance

`seedOf(text)` turns the seed into a number: up to nine digits as they are, anything else by a hash, without regard to capitals or spaces around it. Hand *n* is shuffled from `blend(seed, n)`, so what happened in one hand never changes the cards of the next. A computer player's dice come from the seed, the hand and the number of moves so far. `Math.random()` is used only for textures and sounds. The log gets a line `match` with the seed at every start, and a line `hand` for each hand.

## Moves

`advance(g, move)` takes `'fold'`, `'call'` (also a check) or the sum to raise to, and refuses anything else without changing the match. A saved match is its settings and its moves; `restore` plays them again and gives up if one doesn't fit.

- A raise must be at least as large as the last one. An all-in that is smaller doesn't let those who have spoken raise again.
- `settle` makes one pot for each different sum paid by those still in. The last takes whatever folded players paid beyond it. Odd tokens go to the first winner after the button.

## The computer players

`think` gets a `view`: its two cards, the table, the prices, and how strongly the others have acted. A test swaps the hidden cards and checks that the view stays the same.

It deals the unseen cards 60, 200 or 500 times and counts how often it wins, compares that with the price of a call, and adds its manner: how readily it calls, raises and bluffs. From Even on, an opponent who has raised is dealt better cards in these trials. It runs in a thread of its own.

## Tests

`npm test` also compares hand values with a second, slow judge on 6,000 hands, compares winning chances with known ones, and checks after every hand of 150 random matches that no token was lost or made. That last one found a real fault: tokens of a folded player disappeared. `npm run record` writes the recorded matches again after an intended change.
