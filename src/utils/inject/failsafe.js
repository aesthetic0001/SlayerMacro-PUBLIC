const {commands} = require("../../constants/islands");
const {Vec3} = require("vec3");

function inject(bot) {
    let bossBugTicks = 0
    let lagbackTicks = 0

    bot.deadInterval = setInterval(() => {
        if (((Date.now() - bot.slayer.last_slayer_complete) / 1000 > 360)) {
            console.log(`Bot seems to be idle. Restarting...`)
            bot.webhook.send(`Bot Idle`, `The bot seems to be idle. Restarting...`, "", "#e8ca1d")
            bot.slayer.last_slayer_complete = Date.now()
            bot.slayer.slayer_state = "await_further_action"
            clearInterval(bot.deadInterval)
            bot.emit("restart")
        }
    }, 1000)
    let lastPos = new Vec3(0, 0, 0)
    bot.on(`forcedMove`, () => {
        if (bot.slayer.lobby_state !== "await_start") return
        if (bot.entity.position.distanceTo(lastPos) === 0) lagbackTicks++
        else lagbackTicks = 0
        if (lagbackTicks >= 5) {
            console.log(`Lots of lagback detected.`)
            lagbackTicks = 0
            if (bot.config.slayer_config.aotv_slot) {
                bot.silentUse(bot.config.slayer_config.aotv_slot - 1)
            } else {
                bot.chat(commands[bot.config.slayer])
            }
        }
        lastPos = bot.entity.position.clone()
    })
    bot.on('physicsTick', async () => {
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
