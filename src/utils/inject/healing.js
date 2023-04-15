const {sleep} = require("../time");
const regex = /(\d+)\/(\d+).* (\d+)\/(\d+)✎/g

function inject(bot) {
    bot.lastWand = Date.now()
    bot.lastImpact = Date.now()
    bot.lastAtomSplit = Date.now()
    bot.lastOrb = Date.now()
    bot.orbPosition = null
    bot.mana = {
        max: 0,
        cur: 0
    }
    bot.hp = {
        max: 0,
        cur: 0
    }
    bot.silentUse = (slot) => {
        const currentSlot = bot.quickBarSlot
        bot.setQuickBarSlot(slot)
        bot.rightClick()
        if (bot.config.silentUse) {
            bot.setQuickBarSlot(currentSlot)
        }
    }

    bot.on('messagestr', (msg, position) => {
        if (position === "game_info") {
            const match = regex.exec(msg.replaceAll(",", ""))
            if (match) {
                bot.hp.cur = parseInt(match[1])
                bot.hp.max = parseInt(match[2])
                bot.mana.cur = parseInt(match[3])
                bot.mana.max = parseInt(match[4])
            }
        }
    })

    bot.on('physicsTick', async () => {
        if (bot.slayer.slayer_state === "boss") {
            if (bot.config.slayer === "enderman") {
                if (Date.now() - bot.lastAtomSplit >= 5000 && bot.slayer.slayer_state === "boss") {
                    bot.silentUse(bot.config.slayer_config.main_weapon - 1)
                    bot.lastAtomSplit = Date.now()
                }
                if (bot.target) {
                    if (bot.entity.position.distanceTo(bot.target.position) <= 5) {
                        if (bot.config.slayer_config.orb_slot && (Date.now() - bot.lastOrb > 62000 || (bot.orbPosition ? bot.entity.position.distanceTo(bot.orbPosition) >= 15 : false)) && (bot.mana.cur / bot.mana.max) >= 0.55) {
                            console.log(`Placing orb`)
                            bot.silentUse(bot.config.slayer_config.orb_slot - 1)
                            bot.lastOrb = Date.now()
                            bot.orbPosition = bot.entity.position
                        }
                    }
                }
            }
            if (bot.config.wither_blade_slot) {
                if (Date.now() - bot.lastImpact >= 5500 && (bot.hp.cur / bot.hp.max) <= 0.9) {
                    bot.lastImpact = Date.now()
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
                if (Date.now() - bot.lastWand >= 5500 && (bot.hp.cur / bot.hp.max)) {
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
