# Typing test

A typing test in the browser. Type the text, and a judge gives a dry verdict on the run, with your speed, your accuracy, a chart and the keys you missed most.

- Runs of 15, 30 or 60 seconds, or without a clock: then the run ends with its text, which has 20 to 34 words.
- Three kinds of text: common words (Plain), short lines about work (Office), and lines with capitals, punctuation and numbers (Picky). All were written for this game.
- "Race your best" shows a faint second cursor, which types at the speed of your best run for that time and text.
- "See the evidence" plays your last run again in real time, with every mistake and correction.
- The browser remembers your options, and your best run for each time and text. Nothing is sent anywhere.

## Scoring

- **The clock** starts at the first letter. It uses the time of each key press, and keys after the end do not count.
- **WPM:** the letters of the correct words, with the space after each, divided by 5, per minute. A half-typed last word counts if it is right so far.
- **Raw WPM:** the same for every letter and space you typed, right or wrong.
- **Accuracy:** how many of the letters and spaces you typed were right. A mistake still counts after you correct it, and so does a space before the end of a word.
- **Best:** only runs with at least 80% accuracy count, and only below 1000 WPM.

Two things to know:

- 15 seconds is a noisy measure. One slip changes the result a lot, so use a longer run to compare.
- On-screen keyboards can put in a whole word at once. If the first word arrives whole, the clock starts only when it arrives, so the speed comes out a little too high.

## Run it

You need Node.js and pnpm.

```sh
pnpm install
pnpm dev    # opens a local server
pnpm test   # tests the scoring, the texts and the verdicts
pnpm build
```

The rules are in `src/engine/`, which has no React or browser code. The texts and the verdicts are in `src/content/`.

## Tested with

Chrome on a computer, also with its phone emulation. No real Android phone was tested.

## Where it comes from

This began as a [Frontend Mentor](https://www.frontendmentor.io) challenge. The design, the texts and the code have been replaced since.
