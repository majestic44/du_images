import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, Client, Events,
  GatewayIntentBits, MessageFlags, PermissionFlagsBits,
} from 'discord.js';

const { DISCORD_TOKEN, WELCOME_CHANNEL_ID, SAPPHIRE_AUTHOR_ID } = process.env;
const stickerName = process.env.WELCOME_STICKER_NAME || 'AE Welcome';
const snowflake = /^\d{17,20}$/;
if (!DISCORD_TOKEN || !snowflake.test(WELCOME_CHANNEL_ID) || !snowflake.test(SAPPHIRE_AUTHOR_ID)) {
  console.error('Set DISCORD_TOKEN, WELCOME_CHANNEL_ID, and SAPPHIRE_AUTHOR_ID in .env.');
  process.exit(1);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages] });
const prefix = 'ae-wave:';
const day = 24 * 60 * 60 * 1000;
const waves = new Map();
let stickerId;

setInterval(() => {
  const now = Date.now();
  for (const [key, expires] of waves) if (expires <= now) waves.delete(key);
}, 60_000).unref();

async function start(readyClient) {
  const channel = await readyClient.channels.fetch(WELCOME_CHANNEL_ID);
  if (channel?.type !== ChannelType.GuildText && channel?.type !== ChannelType.GuildAnnouncement) {
    throw new Error('WELCOME_CHANNEL_ID must be a server text or announcement channel.');
  }

  const permissions = channel.permissionsFor(readyClient.user);
  const required = [
    PermissionFlagsBits.ViewChannel,
    PermissionFlagsBits.SendMessages,
    PermissionFlagsBits.ReadMessageHistory,
  ];
  if (!permissions?.has(required)) {
    throw new Error('Give the bot View Channel, Send Messages, and Read Message History in #welcome.');
  }
  if (readyClient.user.id === SAPPHIRE_AUTHOR_ID) {
    throw new Error('SAPPHIRE_AUTHOR_ID must identify the author of the existing Sapphire card.');
  }

  const stickers = await channel.guild.stickers.fetch();
  const matches = stickers.filter(sticker => sticker.name === stickerName && sticker.available);
  if (matches.size !== 1) {
    throw new Error('Find one available server sticker matching WELCOME_STICKER_NAME exactly.');
  }
  stickerId = matches.first().id;
  console.log(`Ready in #${channel.name} with "${stickerName}".`);
}

async function postButton(message) {
  if (!stickerId || message.channelId !== WELCOME_CHANNEL_ID
      || message.author.id !== SAPPHIRE_AUTHOR_ID) return;

  const button = new ButtonBuilder()
    .setCustomId(prefix + message.id)
    .setLabel('Wave to say hi!')
    .setEmoji('👋')
    .setStyle(ButtonStyle.Primary);

  await message.reply({
    content: 'Welcome them aboard with the Astro Engineers sticker.',
    components: [new ActionRowBuilder().addComponents(button)],
    allowedMentions: { parse: [], repliedUser: false },
    nonce: message.id,
    enforceNonce: true,
  });
}

async function handleWave(interaction) {
  if (!interaction.isButton() || interaction.channelId !== WELCOME_CHANNEL_ID
      || interaction.message.author.id !== client.user.id
      || !interaction.customId.startsWith(prefix)) return;

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const expires = interaction.message.createdTimestamp + day;
  if (Date.now() >= expires) {
    await interaction.editReply('This welcome button has expired.');
    return;
  }
  if (!stickerId) {
    await interaction.editReply('The welcome bot is starting. Try again shortly.');
    return;
  }

  const welcomeId = interaction.customId.slice(prefix.length);
  const key = `${welcomeId}:${interaction.user.id}`;
  if (waves.has(key)) {
    await interaction.editReply('You already waved on this welcome, or your wave is sending.');
    return;
  }
  waves.set(key, expires);

  try {
    const welcome = await interaction.channel.messages.fetch(welcomeId);
    if (welcome.author.id !== SAPPHIRE_AUTHOR_ID) throw new Error('Unexpected welcome message author.');
    await welcome.reply({
      stickers: [stickerId],
      allowedMentions: { parse: [], repliedUser: false },
      failIfNotExists: true,
    });
  } catch (error) {
    waves.delete(key);
    console.error('Sticker send failed:', error.code ?? error.message);
    await interaction.editReply('Could not send the sticker. The welcome message or sticker may be unavailable.');
    return;
  }
  await interaction.editReply('Your AE Welcome sticker was sent.');
}

client.once(Events.ClientReady, readyClient => {
  start(readyClient).catch(error => {
    console.error('Setup failed:', error.code ?? error.message);
    client.destroy();
    process.exitCode = 1;
  });
});
client.on(Events.MessageCreate, message => postButton(message).catch(error => {
  console.error('Could not post the welcome button:', error.code ?? error.message);
}));
client.on(Events.InteractionCreate, interaction => handleWave(interaction).catch(error => {
  console.error('Could not process the button click:', error.code ?? error.message);
}));
client.on(Events.Error, error => console.error('Discord client error:', error.code ?? error.message));
client.login(DISCORD_TOKEN).catch(error => {
  console.error('Discord login failed:', error.code ?? error.message);
  client.destroy();
  process.exitCode = 1;
});
