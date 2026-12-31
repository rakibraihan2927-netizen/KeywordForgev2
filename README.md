# KeywordForge AI — Netlify deployment

## Files
- `index.html` — responsive dark SEO keyword generator UI
- `netlify/functions/generate-keywords.js` — secure serverless Gemini API proxy
- `netlify.toml` — Netlify build configuration

## Deploy
1. Upload this folder to a GitHub repository (or drag-and-drop the folder/ZIP into Netlify if your account's deploy flow supports it).
2. In Netlify, create a new site from the repository. Build command can be left blank; publish directory is `.`.
3. Open **Site configuration → Environment variables**.
4. Add `GEMINI_API_KEY` with the API key you create at https://aistudio.google.com/apikey.
5. Trigger a new deploy so the function receives the environment variable.
6. Open the site URL and generate a test keyword list.

## Security
Do not paste your API key into `index.html`, GitHub, or any browser-side field. Keep it only in Netlify environment variables. If a key was ever exposed publicly, revoke it and create a new one.

## Notes
The app uses the Gemini `gemini-3.8-flash` model through the Gemini API `generateContent` endpoint. Google may change model availability, quotas, and free-tier eligibility. The app displays AI-generated keyword ideas, not measured Google search volume, keyword difficulty, or verified competition. Use a keyword research data source to validate those metrics.
