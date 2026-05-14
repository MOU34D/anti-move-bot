require("dotenv").config();

const {
Client,
GatewayIntentBits,
AuditLogEvent,
PermissionsBitField
} = require("discord.js");

const client = new Client({
intents: [
GatewayIntentBits.Guilds,
GatewayIntentBits.GuildVoiceStates,
GatewayIntentBits.GuildModeration
]
});

const moveTracker = new Map();

const LIMIT = 5;
const TIME = 30000;
const TIMEOUT_DURATION = 600000;

client.once("ready", () => {
console.log(`${client.user.tag} online`);
});

client.on("voiceStateUpdate", async (oldState, newState) => {

try {

if (
oldState.channelId &&
newState.channelId &&
oldState.channelId !== newState.channelId
) {

const logs = await oldState.guild.fetchAuditLogs({
limit: 1,
type: AuditLogEvent.MemberMove
});

const entry = logs.entries.first();

if (!entry) return;

const { executor, createdTimestamp } = entry;

if (Date.now() - createdTimestamp > 5000) return;

if (executor.bot) return;

const staff = await oldState.guild.members.fetch(executor.id);

if (
staff.permissions.has(
PermissionsBitField.Flags.Administrator
)
) return;

if (!moveTracker.has(executor.id)) {
moveTracker.set(executor.id, []);
}

const data = moveTracker.get(executor.id);

data.push(Date.now());

const filtered = data.filter(
(t) => Date.now() - t < TIME
);

moveTracker.set(executor.id, filtered);

console.log(
`${executor.tag} moved someone (${filtered.length}/${LIMIT})`
);

if (filtered.length >= LIMIT) {

await staff.timeout(
TIMEOUT_DURATION,
"Too many voice moves"
);

moveTracker.delete(executor.id);

console.log(
`${executor.tag} got timeout`
);
}
}

} catch (err) {
console.log(err);
}
});

client.login(process.env.TOKEN);
