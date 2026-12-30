# Holding Patterns · Farcaster mini app

Standalone static site for **Find your airport**. Search the 3,235-airport index, view each piece, watch the eight available live animations, and share an airport in a Farcaster cast. Mint and allowlist buttons lead to the existing Holding Patterns site and OpenSea collection.

## Deploy as a separate project

Create a new GitHub repository from this folder, then deploy the repository root as a static site. The planned domain in the manifest and share card is `mini.holdingpatterns.xyz`. Point that domain to the deployment or change every occurrence of it in `index.html` and `.well-known/farcaster.json` before publishing.

The owner must sign the deployed domain using the [Farcaster manifest tool](https://farcaster.xyz/~/developers/mini-apps/manifest) and add its `accountAssociation` object to `.well-known/farcaster.json`. Validate the deployed manifest and cast preview. The signing step requires the owner's Farcaster account.

The OpenSea link currently opens the collection overview. Replace it with the exact drop URL when OpenSea publishes the mint. Searching an airport previews art; it does not reserve that airport, since mint assignments are random.

For local testing, run `python -m http.server 8000` from this folder and open `http://localhost:8000`.
