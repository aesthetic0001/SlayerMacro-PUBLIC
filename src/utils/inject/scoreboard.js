const {sleep} = require("../time");

function inject(bot) {
    bot.once("start_allowed", async () => {
        await sleep(5000)
        let scoreboard = ""
        for (const key of Object.keys(bot.scoreboard['1'].itemsMap)) {
            const itemMap = bot.scoreboard['1'].itemsMap[key]
            // /[^\x00-\x7F]/g removes non ascii
            scoreboard = scoreboard + itemMap.displayName.toString().replace(/[^\x00-\x7F]/g, "").trim() + " "
        }

        if (scoreboard.includes()) {
            bot.slayer.slayer_state = "boss"
        } else {
            bot.slayer.slayer_state = "kill"
        }
    })
}

module.exports = {
    inject
}
