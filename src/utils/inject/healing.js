const {sleep} = require("../time");

function inject(bot) {
    bot.lastWand = Date.now()
    bot.lastImpact = Date.now()
    bot.lastAtomSplit = Date.now()

    bot.silentUse = (slot) => {
        const currentSlot = bot.quickBarSlot
        bot.setQuickBarSlot(slot)
        bot.rightClick()
        bot.setQuickBarSlot(currentSlot)
    }

    bot.on('physicsTick', async () => {
        if (bot.slayer.slayer_state === "boss") {
            if (bot.config.slayer === "enderman") {
                if (Date.now() - bot.lastAtomSplit >= 5000 && bot.slayer.slayer_state === "boss") {
                    bot.silentUse(bot.config.slayer_config.main_weapon - 1)
                    bot.lastAtomSplit = Date.now()
                }
            }
            if (bot.config.wither_blade_slot) {
                if (Date.now() - bot.lastImpact >= 6000 && bot.slayer.lobby_state === "await_start") {
                    bot.slayer.slayer_state = "autoheal"
                    bot.aura(false)
                    await bot.lookAt(bot.entity.position.offset(0, -1, 0), true)
                    await sleep(50)
                    bot.silentUse(bot.config.wither_blade_slot - 1)
                    await sleep(100)
                    bot.slayer.slayer_state = "await_start"
                    bot.lastImpact = Date.now()
                }
            }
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
