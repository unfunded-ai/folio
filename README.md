<p align="center"><img src="docs/hero-landscape.webp" alt="A Folio lookbook: cover and a page with one artwork" width="560"></p>

<h1 align="center">Folio</h1>

<p align="center"><b>A lookbook maker. A beautiful PDF of your work, ready to send to a collector or a gallery.</b></p>

<p align="center"><a href="https://unfunded.ai/folio/"><b>unfunded.ai/folio</b></a> · Use it now, nothing to install · Any web browser</p>

---

A collector asks what is available. A gallery wants to see recent work. Most artists then spend an evening fighting a word processor, retyping sizes and prices, and end up with a file too big to send. The paid tools that do it well cost a monthly fee and want an account.

**Folio makes a lookbook in minutes.** A cover with your name and who the selection is for, one work per page with its photograph and facts, and a closing page with how to reach you. Sizes in inches and centimetres. Prices shown, on request, or left out. Photos are made smaller on your own computer, so the PDF stays small enough to email.

Nothing is uploaded. Everything happens in your own browser.

## What it does

- **A cover made for one person.** Your name, the title of the selection, and "Prepared for" the collector or gallery.
- **One work per page.** The photograph beside its title, medium, size, year, a few words and the price.
- **Sizes in both units.** Type them once in inches or centimetres. Folio prints both.
- **One switch for prices.** Show them, say "Price on request", or leave them out. Sold and reserved works say so.
- **Small enough to email.** The page tells you the size before you send.
- **Print or download.** Choose **Print now** for the whole lookbook or **Download the PDF** for a copy to send.
- **Keep an editable copy.** Save a Folio file to change the selection or the name on the cover next time.

## Use it

At [unfunded.ai/folio](https://unfunded.ai/folio/), or from this folder: download it (green **Code** button, then **Download ZIP**), unzip, and double-click `index.html`. It works offline.

Folio starts fresh each time. Choose **Save a Folio file** before leaving or refreshing the page. The file includes your details and photographs. Keep it private. Choose **Open a saved file** to edit it again.

On a shared device, choose **Finish and clear** and confirm when you are done. This clears the page. Your downloaded files stay on the device, so take them with you.

Read the [step-by-step guide](https://unfunded.ai/folio/setup/).

## What is here

`index.html` is the lookbook maker on its own. `folio.js` and `folio-app.js` make the preview and the PDF, with [jsPDF](https://github.com/parallax/jsPDF) (MIT). `assets/print.js` uses the same page layout for direct printing. The sample pictures show a made-up artist and were made with AI.

On unfunded.ai itself, Cloudflare counts page views, without cookies, and opening Folio, making a PDF and printing each ask for one empty address (`/opened/folio`, `/count/folio-pdf`, `/count/folio-print`), so they can be counted. Nothing you typed is in it. A copy anywhere else does neither. How unfunded.ai counts: [Privacy](https://unfunded.ai/license/#privacy).

---

<p align="center"><a href="https://unfunded.ai/folio/"><b>unfunded.ai/folio</b></a> · <a href="https://unfunded.ai/apps/">All the apps</a> · <a href="https://unfunded.ai/journal/">Journal</a> · <a href="LICENSE">License</a></p>

<p align="center">Free for artists (PolyForm Noncommercial 1.0.0, with one added permission): use it to show and sell your own work; read it, change it, share it, just don't sell the app.<br>Made at <a href="https://unfunded.ai"><b>unfunded.ai</b></a>. Real software by one person. AI writes the code: <a href="https://unfunded.ai/about/">how it is made</a>.</p>
