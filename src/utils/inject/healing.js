function inject(bot) {
    bot.lastWand = Date.now()
    bot.silentUse = (slot) => {
        const currentSlot = bot.quickBarSlot
        bot.setQuickBarSlot(slot)
        bot.rightClick()
        bot.setQuickBarSlot(currentSlot)
    }

    bot.on('physicsTick', async () => {
        if (bot.slayer.slayer_state === "boss") {
            if (bot.config.wand_slot) {
                if (Date.now() - bot.lastWand >= 6000) {
                    bot.silentUse(bot.config.wand_slot - 1)
                    bot.lastWand = Date.now()
                }
            }
        }
    })
}

module.exports = {
    inject
}
