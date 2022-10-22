const config = require("config.json")
const mineflayer = require('mineflayer')
const {injector} = require("./src/utils/inject/loader");
const {Matcher} = require(`./src/matchers/${config.slayer}`)
const {slayer, tier, autoslayer} = config;

async function main() {
    const matcher = new Matcher(slayer, tier)
    const bot = mineflayer.createBot({
        username: "aesthetic0001",
        auth: 'microsoft',
        version: "1.8.9",
        host: 'mc.hypixel.net',
        viewDistance: "short"
    })

    // todo: inject and also add entity matchers
    bot.once('inject_allowed', async () => {
        await injector(bot, matcher, config)
    })

    bot.once('spawn', () => {

    })
}

main()
