const {sleep} = require("../time");
let inactiveTicks = 0
let dragonTicks = 0

function inject(bot) {
    bot.handlingMaddox = false
    bot.on('physicsTick', async () => {
        if (bot.slayer.lobby_state === "await_start") {
            const slayerQuestActive = getSlayerState()
            if (!slayerQuestActive && !bot.handlingMaddox && bot.slayer.lobby_state === "await_start") {
                inactiveTicks++
            } else {
                inactiveTicks = 0
            }
            if (inactiveTicks >= 20 && bot.slayer.lobby_state === "await_start") {
                inactiveTicks = 0
                bot.slayer.slayer_state = "await_further_action"
                bot.handlingMaddox = true
                console.log(`No active slayer quest detected. Using maddox...`)
                setTimeout(() => {
                    bot.handlingMaddox = false
                }, 15000)
                bot.silentUse(bot.config.maddox_slot - 1)
            }
        }
    })

    function getSlayerState() {
        if (bot.config.carrier_mode.enabled) {
            bot.slayer.slayer_state = "boss"
            return true
        }
        if (bot.matcher.locate_boss_nametag()) {
            bot.slayer.slayer_state = "boss"
            return true
        }
        let scoreboard = ""
        for (const key of Object.keys(bot.scoreboard['1'].itemsMap)) {
            const itemMap = bot.scoreboard['1'].itemsMap[key]
            scoreboard = scoreboard + itemMap.displayName.toString().replace(/[^\x00-\x7F]/g, "").trim() + " "
        }

        if (scoreboard.includes("Your Damage:")) {
            if (dragonTicks >= 20) {
                dragonTicks = 0
                bot.chat('/l')
                return true
            }
            dragonTicks++
            return true
        }
        dragonTicks = 0
        if (scoreboard.includes("Boss slain!") && !bot.config.assume_autoslayer) {
            bot.slayer.slayer_state = "await_further_action"
            return false
        } else if (scoreboard.includes("Slay the boss")) {
            bot.slayer.slayer_state = "boss"
        } else if (scoreboard.includes("Slayer Quest")) {
            // timeout for pickup
            bot.slayer.slayer_state = "kill"
        } else {
            bot.slayer.slayer_state = "await_further_action"
        }
        return scoreboard.includes("Slayer Quest")
    }
}

module.exports = {
    inject
}
