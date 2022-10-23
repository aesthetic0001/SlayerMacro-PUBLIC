function inject(bot) {
    bot.handlingMaddox = false
    bot.on('physicsTick', () => {
        if (bot.slayer.lobby_state === "await_start") {
            const slayerQuestActive = getSlayerState()
            if (!slayerQuestActive && !bot.handlingMaddox) {
                bot.slayer.slayer_state = "await_further_action"
                bot.handlingMaddox = true
                console.log(`No active slayer quest detected. Using maddox...`)
                bot.silentUse(bot.config.maddox_slot - 1)
            }
        }
    })
    function getSlayerState() {
        let scoreboard = ""
        for (const key of Object.keys(bot.scoreboard['1'].itemsMap)) {
            const itemMap = bot.scoreboard['1'].itemsMap[key]
            scoreboard = scoreboard + itemMap.displayName.toString().replace(/[^\x00-\x7F]/g, "").trim() + " "
        }

        if (scoreboard.includes("Slay the boss")) {
            bot.slayer.slayer_state = "boss"
        } else if (scoreboard.includes("Combat XP")) {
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
