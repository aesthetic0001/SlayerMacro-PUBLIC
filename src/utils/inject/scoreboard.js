const {sleep} = require("../time");
let inactiveTicks = 0

function inject(bot) {
    bot.handlingMaddox = false
    bot.on('physicsTick', async () => {
        if (bot.config.debug.rigorous_debug) {
            console.log(`[DEBUG]: LOBBY STATE: ${bot.slayer.lobby_state} . SLAYER STATE: ${bot.slayer.slayer_state}`)
        }
        if (((Date.now() - bot.slayer.last_slayer_complete) / 1000) >= 360) {
            console.log(`It has been quite a while since the last slayer boss was spawned and killed! Restarting.`)
            bot.slayer.last_slayer_complete = Date.now()
            bot.slayer.slayer_state = "await_further_action"
            bot.emit("restart")
        }
        if (bot.slayer.lobby_state === "await_start") {
            const slayerQuestActive = getSlayerState()
            if (!slayerQuestActive && !bot.handlingMaddox && bot.slayer.lobby_state === "await_start") {
                inactiveTicks++
            } else {
                inactiveTicks = 0
            }
            if (inactiveTicks >= 20) {
                inactiveTicks = 0
                bot.slayer.slayer_state = "await_further_action"
                bot.handlingMaddox = true
                console.log(`No active slayer quest detected. Using maddox...`)
                await sleep(5000)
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
            if (bot.config.debug.rigorous_debug) {
                console.log(`[DEBUG]: DRAGON IN LOBBY`)
            }
            bot.chat(`/l`)
            return true
        }
        if (scoreboard.includes("Boss slain!") && !bot.config.assume_autoslayer) {
            if (bot.config.debug.rigorous_debug) {
                console.log(`[DEBUG]: BOSS SLAIN: AWAITING EXP COLLECT`)
            }
            bot.slayer.slayer_state = "await_further_action"
            return false
        } else if (scoreboard.includes("Slay the boss")) {
            if (bot.config.debug.rigorous_debug) {
                console.log(`[DEBUG]: SLAY THE BOSS DETECTED`)
            }
            bot.slayer.slayer_state = "boss"
        } else if (scoreboard.includes("Slayer Quest")) {
            if (bot.config.debug.rigorous_debug) console.log(`[DEBUG]: KILL MOBS STATE DETECTED`)
            bot.slayer.slayer_state = "await_pickup"
            // timeout for pickup
            setTimeout(() => {
                bot.slayer.slayer_state = "kill"
                bot.pickingUp = false
            }, 2500)
        } else {
            if (bot.config.debug.rigorous_debug) console.log(`[DEBUG]: NO DATA FROM SCOREBOARD`)
            bot.slayer.slayer_state = "await_further_action"
        }
        return scoreboard.includes("Slayer Quest")
    }
}

module.exports = {
    inject
}
