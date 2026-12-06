# Astro Engineers Welcome Wave

This companion watches for new Sapphire posts in the configured welcome channel. It replies to each one with a **Wave to say hi!** button. Clicking the button posts the server's actual **AE Welcome** sticker as a bot reply to the original Sapphire card. The bot confirms the click privately.

## Discord setup

1. Upload the **AE Welcome** sticker in Astro Engineers. The bot looks up its exact name from the server, so you can use either the animated or static version.
2. Open the Discord Developer Portal and create an app named **AE Welcome Wave**. In **Installation**, enable **Guild Install** and select **Discord Provided Link**. Add the `bot` scope under **Default Install Settings → Guild Install**.
3. Use the install link to add it to Astro Engineers. Give the bot **View Channel**, **Send Messages**, and **Read Message History** in **#welcome**. If the channel is read-only for members, add a channel permission override for this bot. Leave the **Interactions Endpoint URL** empty and leave privileged intents off.
4. In the portal's **Bot** tab, copy the bot token straight into your local `.env`. Keep the token private.
5. In Discord, turn on **User Settings → Advanced → Developer Mode**. Right-click **#welcome** to copy its channel ID. Right-click the author of an actual Sapphire welcome card and copy the user ID. Use the card's displayed author so this also works with Sapphire custom branding.
6. Keep Sapphire's welcome cards enabled. Keep **#welcome** for Sapphire's welcome posts, because the companion matches by author and channel. In Discord **Server Settings → Engagement → System Messages**, turn off **Prompt members to reply to welcome messages with a sticker**. If Discord also posts a join greeting in the same channel, turn off its random welcome messages. Older Discord layouts show these options under **Overview**.

- [Discord Developer Portal](https://discord.com/developers/applications)
- [Discord bot installation guide](https://docs.discord.com/developers/quick-start/getting-started)
- [Discord guide to copying IDs](https://support.discord.com/hc/en-us/articles/206346498-Where-can-I-find-my-User-Server-Message-ID)

## Configure and run

In PowerShell, use `Copy-Item .env.example .env`. On Linux, use `cp .env.example .env`. Open `.env` and fill in the token, channel ID, and Sapphire author ID. Edit `WELCOME_STICKER_NAME` only if the uploaded Discord sticker has a different name.

For a local test with Node.js **24.17 or newer**:

```sh
npm ci
npm start
```

For always-on hosting in Docker:

```sh
docker compose up -d --build
docker compose logs -f
```

The container connects outbound to Discord and requires no inbound port. Run one instance at a time.

## Test in Discord

Wait for the log to say `Ready in #welcome with "AE Welcome".` Trigger a new Sapphire welcome in the actual channel. Click the button with a regular member account, verify that the sticker appears as a reply to the card, and click again to confirm the duplicate is blocked.

The bot handles new cards while online. Buttons expire after 24 hours, and one wave per member per card is enforced while the bot process is running. A restart clears that duplicate-click tracking. If the bot stops with a permissions or sticker error, check the channel overrides and the exact name of the server's sticker, then restart the bot.
