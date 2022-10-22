const config = require("config.json")
const mineflayer = require('mineflayer')
const {injector} = require("./src/utils/inject/loader");
const {Matcher} = require(`./src/matchers/${config.slayer}`)
const {slayer, tier, autoslayer} = config;

async function main() {
    const bot = mineflayer.createBot({
        username: "aesthetic0001",
        auth: 'microsoft',
        version: "1.8.9",
        host: 'mc.hypixel.net',
        viewDistance: "short"
    })

    bot.matcher = new Matcher(slayer, tier)
    bot.config = config

    // todo: inject and also add entity matchers
    bot.once('inject_allowed', async () => {
        await injector(bot)
    })

    bot.once('spawn', () => {

    })
}

main()
