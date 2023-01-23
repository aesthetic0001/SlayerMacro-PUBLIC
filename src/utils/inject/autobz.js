function inject(bot) {
    bot.on('physicsTick', () => {
        if (bot.slayer.lobby_state === "await_start") {
            const slots = bot.inventory.slots.filter((item) => {
                return item
            }).length - 4
            if (slots >= 29) {
                console.log("Selling to bazaar")
                bot.webhook.send(`Selling to bazaar`, `There are \`${slots}\` items in your inventory. Selling to bazaar to empty inventory...`, "", "#de20f8")
                bot.slayer.lobby_state = "bz_insta_sell"
                bot.chat('/bz')
            }
        }
    })
}

module.exports = {
    inject
}
