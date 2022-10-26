const config = require("./config.json")
const mineflayer = require('mineflayer')
const {initRPC} = require("./src/utils/rpc");
const {commands} = require("./src/constants/islands");
const {names} = require("./src/constants/islands");
const {sleep} = require("./src/utils/time");
const {locraw} = require("./src/constants/regex");
const {injector} = require("./src/utils/inject/loader");
const {Matcher} = require(`./src/matchers/${config.slayer}`)
const {slayer, tier, autoslayer, slayer_configs, wand_slot, maddox_slot, only_kill_own_boss} = config;
const {GoalNear} = require('mineflayer-pathfinder').goals

process.on("uncaughtException", (exception) => {
    if (exception.toString().includes("GoalChanged")) return
    console.log(exception.stack)
})
async function main() {
    initRPC()
    const bot = mineflayer.createBot({
        username: "aesthetic0001",
        auth: 'microsoft',
        version: "1.8.9",
        host: 'mc.hypixel.net',
        viewDistance: "far"
    })

    bot.addChatPattern('locraw', locraw, {parse: true})

    bot.slayer = {
        lobby_state: "not_in_skyblock",
        slayer_state: "kill"
    }

    bot.config = {
        slayer, tier, autoslayer, maddox_slot, wand_slot, only_kill_own_boss, slayer_config: slayer_configs[slayer]
    }
    bot.matcher = new Matcher(bot)
    bot.customVerticalVelocity = 0
    bot.customHorizontalVelocity = 0

    bot.on('spawn', async () => {
        bot.slayer.lobby_state = `await_locraw`
        await sleep(2500)
        bot.chat('/locraw')
    })

    bot.once('login', async () => {
        await injector(bot)
    })

    bot.on('message', (msg, position) => {
        if (position === "game_info") return
        if (msg.toString().startsWith("✆") && msg.toString().endsWith("[OPEN MENU]")) {
            console.log(`Detected Maddox callback: ${msg.extra[msg.extra.length - 1].clickEvent.value}`)
            bot.chat(msg.extra[msg.extra.length - 1].clickEvent.value)
        }
        console.log(msg.toAnsi())
    })

    bot.on('messagestr', async (message) => {
        if (message.trim() === "SLAYER QUEST COMPLETE!") {
            bot.slayer.slayer_state = "await_further_action"
        }
        if (message.trim() === "SLAYER QUEST FAILED!" || message.trim().startsWith("☠ You")) {
            bot.slayer.slayer_state = "await_further_action"
            await sleep(15000)
            bot.slayer.lobby_state = "await_warp_back"
        }
    })

    bot.on('physicsTick', async () => {
        bot.entity.effects['1'] = {}
        bot.entity.effects['1'].amplifier = 9
        bot.entity.effects['1'].duration = Infinity
        bot.entity.effects['1'].id = 1
        if (bot.slayer.lobby_state === "await_warp_back") {
            bot.slayer.lobby_state = "warping_back"
            bot.chat(commands[slayer])
            await sleep(5000)
            if (slayer === "spider") {
                await bot.pathfinder.goto(new GoalNear(-323, 78, -238, 3))
            }
            bot.slayer.lobby_state = `await_start`
        }
    })

    bot.on('chat:locraw', async (match) => {
        const server = match[0][0]
        console.log(`In server ${server}`)
        switch (server) {
            case "limbo": {
                bot.slayer.lobby_state = `limbo`
                console.log(`Going out of limbo`)
                await sleep(5000)
                bot.chat('/lobby')
                break;
            }
            // where we aren't in skyblock
            default: {
                const gametype = match[0][2]
                console.log(`Currently in ${gametype} lobby`)
                switch (gametype) {
                    case "SKYBLOCK": {
                        const mode = match[0][4]
                        console.log(`In mode ${mode}`)
                        console.log(`Warping to ${commands[slayer]}`)
                        bot.chat(commands[slayer])
                        if (mode !== names[slayer]) {
                            bot.slayer.lobby_state = `in_skyblock`
                        } else {
                            console.log(`Starting macro`)
                            await sleep(5000)
                            bot.chat('/p warp')
                            if (slayer === "spider") {
                                await bot.pathfinder.goto(new GoalNear(-323, 78, -238, 3))
                            }
                            bot.slayer.lobby_state = `await_start`
                        }
                        break;
                    }
                    default: {
                        bot.slayer.lobby_state = `not_in_skyblock`
                        console.log(`Going to skyblock`)
                        await sleep(5000)
                        bot.chat('/play sb')
                        bot.chat(`/p t3rn`)
                        // await sleep(500)
                        // bot.chat('/p holyness')
                        // await sleep(500)
                        // bot.chat('/p catgirlbmpro')
                        break;
                    }
                }
                break;
            }
        }
    })
}

main()
