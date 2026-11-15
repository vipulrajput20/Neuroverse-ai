# NEUROVERSE AI — Live AI upgrade

## Run it
1. Install Node.js (LTS) if it is not installed.
2. Open this folder in VS Code.
3. In Terminal, run: `npm install`
4. Copy `.env.example` and name the copy `.env`.
5. Open `.env` and replace `put_your_api_key_here` with your own API key. Never share this key or put it in `script.js`.
6. Run: `npm start`
7. Open `http://localhost:3000` in your browser. Do not open `index.html` directly for the live API version.

## Notes
- A valid OpenAI API key and API billing/credits may be required. ChatGPT subscription and API billing are separate.
- If the selected model is not available to your API project, change `OPENAI_MODEL` in `.env` to a model your account can access.
- Health check: `http://localhost:3000/api/health`
- `.env` is ignored by Git. Do not upload it or share screenshots that show the key.
