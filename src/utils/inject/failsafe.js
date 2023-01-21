const {sleep} = require("../time");

function inject(bot) {
    let stuckTicks = 0
    bot.on('physicsTick', async () => {
        if (bot.slayer.slayer_state === "boss" && !bot.target && !bot.config.carrier_mode.enabled) {
            stuckTicks++
        } else {
            stuckTicks = 0
        }
        if (stuckTicks >= 100) {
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
