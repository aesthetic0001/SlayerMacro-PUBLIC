function inject(bot) {
    bot.on('physicsTick', () => {
        if (bot.slayer.lobby_state === "await_start") {
            getSlayerState()
        }
    })
    function getSlayerState() {
        let scoreboard = ""
        for (const key of Object.keys(bot.scoreboard['1'].itemsMap)) {
            const itemMap = bot.scoreboard['1'].itemsMap[key]
            // /[^\x00-\x7F]/g removes non ascii
            scoreboard = scoreboard + itemMap.displayName.toString().replace(/[^\x00-\x7F]/g, "").trim() + " "
        }

        if (scoreboard.includes("Slay the boss")) {
            bot.slayer.slayer_state = "boss"
        } else {
            bot.slayer.slayer_state = "kill"
        }
    }
}

module.exports = {
    inject
}
