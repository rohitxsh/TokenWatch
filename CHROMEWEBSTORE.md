# Chrome Web Store Listing: TokenWatch

> Last Updated: 2026-11-04. Not included in the uploaded ZIP.

## Package
Upload `TokenWatch-1.2.0.zip`, which holds only: manifest.json, background.js, shared.js, popup.*, options.*, adapters/, icons/.

## Store listing tab

**Name:** TokenWatch

**Short description (from manifest, 109 chars):**
Shows your AI subscription usage limits and API credits in one place, using your existing logged-in sessions.

**Detailed description:**
```
TokenWatch shows how much of your AI subscription limits you have used, and your API credit balances, in one toolbar popup.

FEATURES
• Claude: 5-hour and weekly limits, per-model weekly limits on Max plans, and your plan tier
• ChatGPT: 5-hour and weekly plan limits
• Gemini: current and weekly limits
• Claude Console: this month's API spend against your spend limit, and your prepaid credit balance
• OpenAI Platform (optional, off by default): your API credit balance
• DeepSeek Platform (optional, off by default): your API balance and total cost
• A reset time and countdown for every limit
• Green, amber and red bars as you approach a limit
• A toolbar badge with your highest usage. Choose which services and limits it covers
• Automatic refresh every 15 minutes (adjustable, or off)
• Choose which services appear and in what order

HOW TO USE
1. Sign in to the services you use (for example claude.ai or chatgpt.com) in Chrome as usual.
2. Click the TokenWatch icon. Your usage loads automatically.
3. Open Options (the gear icon) to pick services, card order, refresh interval and badge settings.
If a card says "Not logged in", click the button on the card to open that site, sign in, then press Refresh.

PRIVACY
TokenWatch reads your usage only from the sites you are already signed in to, and only from your own account. Your usage figures and settings stay on your device. Nothing is sent to the developer or any third party. No analytics, no tracking, no API keys.

PERMISSIONS
• "Read and change your data on claude.ai, chatgpt.com, gemini.google.com, platform.claude.com, platform.openai.com and platform.deepseek.com": needed to request your usage and credit figures from those sites. TokenWatch does not access any other site.

TokenWatch is an independent project and is not affiliated with, endorsed by or sponsored by Anthropic, OpenAI, Google or DeepSeek. Claude, ChatGPT and Gemini are trademarks of their respective owners.

SUPPORT
Report a problem or suggest a feature: https://github.com/rohitxsh/TokenWatch/issues
```

**Category:** Productivity → Tools
**Language:** English

**Graphics:**
- Store icon: `icons/icon128.png` (128×128)
- Screenshot: `tokenwatch-screenshot-1280x800.png`
- Small promo tile: `tokenwatch-tile-440x280.png`

**Homepage URL:** https://github.com/rohitxsh/TokenWatch
**Support URL:** https://github.com/rohitxsh/TokenWatch/issues

## Privacy tab

**Single purpose:**
Shows the user's own usage limits and API credit balances for the AI services they are signed in to, in one toolbar popup.

**Permission justifications:**

| Permission | Justification |
|---|---|
| storage | Saves the user's settings (services shown, card order, refresh interval, badge choices) and the latest usage figures on the device, so the popup opens instantly and the toolbar badge can show the highest usage. |
| alarms | Refreshes usage in the background on the interval the user picks (default 15 minutes, minimum 5) so the toolbar badge stays current. The user can turn this off in Options. |
| scripting | When a background request to a supported site fails (for example when the site only accepts requests from a page that has passed its security check), TokenWatch repeats the same usage request inside a tab of that site the user already has open and reads only the response. For platform.openai.com and platform.deepseek.com, whose login is kept inside the page, the request always runs in the open tab so the login token never leaves the page. Only used on the six hosts below. The extension never opens tabs on its own. |
| Host permissions | Each host is a site whose usage TokenWatch shows: claude.ai (Claude plan limits), chatgpt.com (ChatGPT plan limits), gemini.google.com (Gemini limits), platform.claude.com (Claude Console spend and credits), platform.openai.com (OpenAI API credit balance), platform.deepseek.com (DeepSeek API balance and total cost). It only requests the usage and billing data of the user's own account on these sites. |

**Remote code:** No, I am not using remote code. All JavaScript is in the package.

**Data usage, what is collected (tick these):**
- Authentication information: the browser's existing sign-in cookies are sent to each site with its usage request. A ChatGPT access token and a Gemini page token are held in memory for up to 10 minutes and sent back only to the site that issued them. None are stored or sent anywhere else.
- Website content: plan name, usage percentages, reset times, API spend and credit balances read from those sites, stored locally.

Leave every other type unticked: personally identifiable info, health, financial and payment, personal communications, location, web history, user activity.

**Certifications (tick all three):**
- I do not sell or transfer user data to third parties, apart from the approved use cases
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

**Privacy policy URL:** https://github.com/rohitxsh/TokenWatch/blob/main/PRIVACY.md

## Distribution tab
Visibility: Public. Regions: all regions. Free.

## Test instructions tab (for the reviewer)
```
TokenWatch shows usage for accounts the user is already signed in to in Chrome. To see data, sign in to any of claude.ai, chatgpt.com or gemini.google.com in the same browser, then click the TokenWatch icon. Without a signed-in account each card shows "Not logged in" and a button that opens the site. OpenAI Platform is off by default. Turn it on in Options; it needs an open platform.openai.com tab while signed in. DeepSeek Platform is the same: off by default, and it needs an open platform.deepseek.com tab.
```

## Version history
| Version | Date | Changes | Status |
|---|---|---|---|
| 1.2.0 | 2026-11-04 | First store submission | Draft |
