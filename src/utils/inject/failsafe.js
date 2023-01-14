const {sleep} = require("../time");

function inject(bot) {
    let stuckTicks = 0
    bot.on('physicsTick', async () => {
        if (bot.slayer.slayer_state === "boss" && !bot.target) {
            stuckTicks++
        } else {
            stuckTicks = 0
        }
        if (stuckTicks >= 50) {
            bot.slayer.lobby_state = "self_fixing"
            bot.slayer.slayer_state = "await_further_action"
            bot.handlingMaddox = true
            console.log(`Boss bug - cancelling quest`)
            await sleep(5000)
            bot.silentUse(bot.config.maddox_slot - 1)
        }
    })
}

module.exports = {
    inject
}
