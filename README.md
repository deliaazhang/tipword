
## use Claude outside of claude.ai (Vercel)

1. import this repo on [vercel.com/new](https://vercel.com/new)
2. Project → Settings → Environment Variables → add `ANTHROPIC_API_KEY` (from [console.anthropic.com](https://console.anthropic.com))
3. redeploy. the page calls `api/find`, which asks Claude Haiku with your key kept on the server.

on GitHub Pages there's no server, so it quietly falls back to Datamuse.
