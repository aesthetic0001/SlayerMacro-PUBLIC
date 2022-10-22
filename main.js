const config = require("config.json")
const mineflayer = require('mineflayer')

async function main() {
    const bot = mineflayer.createBot({
        username: "aesthetic0001",
        auth: 'microsoft',
        version: "1.8.9",
        host: 'mc.hypixel.net',
        viewDistance: "short"
    })

    // todo: inject and also add entity matchers

    bot.once('spawn', () => {

    })
}

main()
