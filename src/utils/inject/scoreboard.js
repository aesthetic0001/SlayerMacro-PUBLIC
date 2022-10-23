const {sleep} = require("../time");

function inject(bot) {
    bot.once("start_allowed", async () => {
        await sleep(10000)
        console.log(bot.scoreboard)
    })
}

module.exports = {
    inject
}
