# TokenWatch Privacy Policy

Last updated: 2026-11-04

TokenWatch shows your usage limits and API credit balances for Claude, ChatGPT, Gemini, the Claude Console, the OpenAI Platform and the DeepSeek Platform in one popup. It does this with the sessions you are already signed in with in Chrome. This policy explains what data it handles and where that data goes.

## What data the extension handles

**Authentication information.** To read your usage, TokenWatch sends requests to the same sites you are signed in to, and only to those sites:

- claude.ai, chatgpt.com, gemini.google.com and platform.claude.com: Chrome attaches your existing cookies for that site to the request. TokenWatch does not read or store those cookies.
- chatgpt.com: TokenWatch gets a short-lived access token from chatgpt.com and sends it back only to chatgpt.com. It keeps the token in memory for at most 10 minutes and never writes it to disk.
- gemini.google.com: TokenWatch reads a request token from the Gemini page and sends it back only to gemini.google.com. It keeps the token in memory for at most 10 minutes and never writes it to disk.
- platform.openai.com (off by default): the request runs inside a platform.openai.com tab you already have open, using the dashboard login stored in that page. The login token never leaves that tab. Only the credit balance comes back to the extension.
- platform.deepseek.com (off by default): works the same way, inside a platform.deepseek.com tab you already have open. The login token never leaves that tab. Only the balance and total cost come back to the extension.

**Website content.** From each of those sites, TokenWatch reads your plan name, how much of each usage limit you have used, when each limit resets, and your API spend, spend limit and credit balance.

## Where data is stored

- Your settings and the usage figures above are saved in Chrome's local extension storage on your device.
- If you turn on the Debug view, the last raw response from each site is kept in Chrome's session storage, which is held in memory and cleared when Chrome closes. Account email and user ID fields are removed from ChatGPT responses before they are kept.

## Data sharing

TokenWatch sends no data to the developer or to any third party. The only network requests it makes go to the sites listed above, to read your own account's usage. It has no analytics, tracking, advertising or remote code. Your data is not sold, not used for anything other than showing your usage, and not used to decide creditworthiness or for lending.

## Retention and deletion

Saved usage figures are overwritten on every refresh. To delete everything TokenWatch has stored, remove the extension from Chrome.

## Not affiliated

TokenWatch is an independent project. It is not affiliated with, endorsed by or sponsored by Anthropic, OpenAI, Google or DeepSeek. Claude, ChatGPT and Gemini are trademarks of their respective owners.

## Changes

If the way TokenWatch handles data changes, this policy will be updated and the date above will change.

## Contact

Open an issue at https://github.com/rohitxsh/TokenWatch/issues
