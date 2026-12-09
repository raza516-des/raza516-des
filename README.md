# Ashden Manor

A one-page website for Ashden Manor, a fictional Georgian wedding venue, with the **MatchMaker**: a
pricing tool that gives couples an itemised price for their date without having to email anybody.

Built by Raza Elahi as a two-stage trial task for the Website Designer role at The Wedding Marketers.

**Live site:** https://ashden-manor-raza.pages.dev

## What's in here

```
index.html              the page
css/style.css           all the styles
js/pricing.js           the venue's price list and the quote() function (the only place prices live)
js/matchmaker.js        the MatchMaker: reads the answers, shows the itemised quote, captures the lead
js/main.js              everything else: header, scroll reveals, photo viewer, sparks, enquiry form
js/vendor/lenis.min.js  smooth scrolling (Lenis 1.3.26, MIT)
images/                 photos from the venue's asset folder, in AVIF, WebP and JPEG at several sizes
fonts/                  Cinzel and Cormorant Garamond (SIL Open Font License, see the OFL files)
tests/pricing.test.mjs  checks quote() against the brief's price list
favicon.svg             the crest, traced from the venue's logo
```

Plain HTML, CSS and JavaScript: no build step and no dependencies.

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
```

## Publish it with GitHub Pages

Settings → Pages → Build and deployment → Source: **Deploy from a branch**, then choose `main` and
`/ (root)`. All paths are relative, so it works at `username.github.io/repo-name/`.

## Test the prices

Needs Node 18 or newer. No install.

```bash
npm test
```

The test writes the brief's price list out a second time, in the brief's own words, and checks
`quote()` against it for every month, every day of the week and every day-guest count from 1 to 100,
with and without evening guests and each add-on: 99,792 combinations. It also checks the worked
examples, the 50 / 51 / 100 guest edges, the November to March season across New Year, and that
anything outside the price list is refused rather than guessed.

## The prices

| Exclusive use, full day | Nov to Mar | Apr, May, Oct | Jun to Sep |
| --- | --- | --- | --- |
| Monday to Thursday | £4,500 | £5,500 | £6,500 |
| Friday or Sunday | £6,000 | £7,500 | £9,000 |
| Saturday | £8,000 | £10,000 | £12,000 |

Venue hire includes 50 guests. Additional day guests are £95 each. Evening guests (from 8 pm) are
£45 each, a ceremony in the gardens is £750, and the private dressing room the night before is £400.

**One judgement call:** the venue allows "maximum 100 guests through the day", so day and evening
guests together are capped at 100. Raising day guests lowers evening guests to fit, and the page says
so. To read it as day guests only, change `maxEveningGuests()` in `js/pricing.js`.

## Notes

- The page was designed and built in Astro, then exported to plain files for this repository. The
  `data-astro-cid-*` attributes in the HTML and CSS are left over from that: they keep each section's
  styles separate, so leave them in place.
- Neither form sends anything, as the brief asked. To make them live, post the form data from the
  submit handlers in `js/matchmaker.js` and `js/main.js`.
- With "reduce motion" switched on, the animations don't run and everything is shown straight away.
- Photos and the logo come from the trial brief's asset folder. Ashden Manor is fictional.
