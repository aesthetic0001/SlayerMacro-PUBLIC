const {commands} = require("../../constants/islands");
const {Vec3} = require("vec3");

function inject(bot) {
    let bossBugTicks = 0
    let stuckTicks = 0
    bot.deadInterval = setInterval(() => {
        if (((Date.now() - bot.slayer.last_slayer_complete) / 1000 > 360)) {
            console.log(`Bot seems to be idle. Restarting...`)
            bot.webhook.send(`Bot Idle`, `The bot seems to be idle. Restarting...`, "", "#e8ca1d")
            bot.slayer.last_slayer_complete = Date.now()
            bot.slayer.slayer_state = "await_further_action"
            bot.emit("restart")
        }
    }, 1000)
    let lastPos = new Vec3(0, 0, 0)
    bot.on(`forcedMove`, () => {
        console.log(`Force move detected. ${bot.entity.position}. Dist from last lagback pos: ${bot.entity.position.distanceTo(lastPos)}`)
        lastPos = bot.entity.position.clone()
    })
    bot.on('physicsTick', async () => {
        if (bot.slayer.lobby_state === "await_start") {
            if (bot.blockAt(bot.entity.position.offset(0, -1, 0))?.type === 160) {
                stuckTicks++
            } else {
                stuckTicks = 0
            }
            if (stuckTicks >= 5) {
                console.log(`Bot seems to be stuck in a glass pane`)
                stuckTicks = 0
                bot.chat(commands[bot.config.slayer])
            }
        }
        if (bot.slayer.slayer_state === "boss" && !bot.target && !bot.config.carrier_mode.enabled) {
            bossBugTicks++
        } else {
            bossBugTicks = 0
        }
        if (bot.slayer.slayer_state === "boss" && bot.target) {
            bot.slayer.last_boss = Date.now()
        }
        if (bossBugTicks >= 100) {
            bot.slayer.lobby_state = "self_fixing"
            bot.slayer.slayer_state = "await_further_action"
            bot.handlingMaddox = true
            console.log(`Boss bug - cancelling quest`)
            bot.silentUse(bot.config.maddox_slot - 1)
        }
    })
}

module.exports = {
    inject
}
