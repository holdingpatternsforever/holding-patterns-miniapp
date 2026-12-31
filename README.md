# Holding Patterns · Farcaster mini app

Standalone static site for **Find your airport**. Search the 3,235-airport index, view each piece, watch the 49 live animations (the same airports that draw on the website), and share an airport in a Farcaster cast. Mint and allowlist buttons lead to the existing Holding Patterns site and OpenSea collection.

## Deploy as a separate project

Deploy this repository root as the `holdingpatternz` Vercel project. The manifest and share card use `holdingpatternz.vercel.app`.

The owner must sign the deployed domain using the [Farcaster manifest tool](https://farcaster.xyz/~/developers/mini-apps/manifest) and add its `accountAssociation` object to `.well-known/farcaster.json`. Validate the deployed manifest and cast preview. The signing step requires the owner's Farcaster account.

The OpenSea link currently opens the collection overview. Replace it with the exact drop URL when OpenSea publishes the mint. Searching an airport previews art; it does not reserve that airport, since mint assignments are random.

Airport shares use `/api/share?airport=CODE` to serve a Farcaster card with that airport's 600 × 400 image, then launch `/?airport=CODE`. The in-app preview loads the full 720 × 720 artwork from the official Holding Patterns site, with a local thumbnail fallback.

The home screen also contains eight live drawing examples and the mint schedule published on the official website. Keep the dates, limits, prices, and allowlist link in `index.html` and `app.js` aligned with that site when launch plans change. The countdown reflects scheduled phase times; OpenSea determines actual mint availability.

External links use Farcaster's `openUrl` action inside a Mini App and remain ordinary links in a browser. The collection site and OpenSea disallow cross-origin iframe embedding, so the host client controls how those destinations appear.

The About and FAQ sections summarize the official site's collector information. The three-round Control Tower trivia uses the bundled airport data; answers about geography, palette, and runway count are generated in the browser.

For local testing, run `python -m http.server 8000` from this folder and open `http://localhost:8000`.

## Allowlist sign-up

The mini app has its own allowlist form (`allowlist.js`) that writes to the same list as the website, through `https://www.holdingpatterns.xyz/api/allowlist`. That API allows this mini app's origin (CORS) and checks everything it checks for the website: the proof-of-work bot check, a free wallet signature, the written answer, the airport code and the per-connection limits.

Inside Farcaster, people sign with their Farcaster wallet, and a Quick Auth token (`sdk.quickAuth.getToken()`, issued for `holdingpatternz.vercel.app`) proves their Farcaster account, so each account joins once. Their Farcaster username fills the handle. Anyone who wants to use a different wallet, such as the one they mint with on OpenSea, can open the website's form, which gets their handle filled in. Outside Farcaster the section points to the website.

If the mini app moves to another domain, add it to `ALLOWLIST_ORIGINS` (with `https://`) and `ALLOWLIST_FC_DOMAINS` (without) in the website's Vercel settings.

## Profile and settings

Inside Farcaster, the round picture at the top right opens your profile: your Farcaster picture and name, whether you're on the allowlist (checked with a Quick Auth token against `https://www.holdingpatterns.xyz/api/allowlist?me`), a button to cast about it any time, and settings kept on your device: home airport, still images instead of live drawings, and adding the app to your Farcaster apps.
