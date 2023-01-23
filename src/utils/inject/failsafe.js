let deadInterval

function inject(bot) {
    let bossBugTicks = 0
    if (!deadInterval) {
        deadInterval = setInterval(() => {
            if (((Date.now() - bot.slayer.last_boss) / 1000 > 180) || ((Date.now() - bot.slayer.last_slayer_complete) / 1000 > 240)) {
                console.log(`Bot seems to be idle. Restarting...`)
                bot.webhook.send(`Bot Idle`, `The bot seems to be idle. Restarting...`, "", "#e8ca1d")
                bot.slayer.last_slayer_complete = Date.now()
                bot.slayer.slayer_state = "await_further_action"
                bot.emit("restart")
                clearInterval(deadInterval)
                deadInterval = null
            }
        }, 1000)
    }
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
