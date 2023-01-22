const {sleep} = require("../time");
const {windowLocations} = require("../../constants/slayerWindow");
const Item = require('prismarine-item')("1.8.9")

function inject(bot) {
    bot.click = (slot, clickMode = "middle") => {
        const window = bot.currentWindow || bot.inventory
        bot.actionId++
        // we send the packet ourselves because clickWindow awaits an update, causing a memory leak
        switch (clickMode) {
            case "left": {
                bot._client.write('window_click', {
                    windowId: window.id,
                    slot,
                    mouseButton: 0,
                    action: bot.actionId,
                    mode: 0,
                    item: Item.toNotch(window.slots[slot])
                })
                break;
            }
            case "middle": {
                bot._client.write('window_click', {
                    windowId: window.id,
                    slot,
                    mouseButton: 2,
                    action: bot.actionId,
                    mode: 3,
                    item: {
                        blockId: -1
                    }
                })
                break;
            }
        }
    }

    bot.on('messagestr', async (msg) => {
        if (msg === "Warped to The End!") {
            bot.chat('/l')
        }
        if (msg === "Your unsuccessful quest has been cleared out!" || msg === "Your Slayer Quest has been cancelled!") {
            console.log(`Quest cancelled or cleared`)
            await sleep(2000)
            bot.handlingMaddox = false
            bot.slayer.slayer_state = "kill"
            bot.slayer.lobby_state = "await_start"
        }
    })

    bot.on('windowClose', async (window) => {
        if (!window) return
        const windowTitle = JSON.parse(window.title).translate
        if (windowTitle === "Confirm") {
            console.log(`Maddox handled`)
            await sleep(2000)
            bot.handlingMaddox = false
            bot.slayer.slayer_state = "kill"
        }
    })

    bot.on('windowOpen', async (window) => {
        if (!window) return
        const windowTitle = JSON.parse(window.title).translate
        console.log(`> Window opened: ${windowTitle}`)
        bot.actionId = 0
        if (windowTitle.startsWith("Bazaar")) {
            bot.click(47)
            return
        }
        // windowLocations
        switch (windowTitle) {
            case "Slayer": {
                if (window.slots[13].type === 159) {
                    console.log("Clearing out failed slayer")
                    bot.click(13)
                } else {
                    const displayName = window.slots[13].nbt.value.display.value.Name.value
                    switch (displayName) {
                        case "§aSlayer Quest Complete!": {
                            bot.click(13)
                            break;
                        }
                        default: {
                            bot.click(windowLocations[bot.config.slayer])
                            break;
                        }
                    }
                }
                break;
            }
            case "Confirm": {
                bot.click(11)
                break;
            }
            case "Are you sure?": {
                bot.click(11)
                await sleep(2000)
                bot.closeWindow(window)
                await sleep(2000)
                bot.slayer.lobby_state = "await_start"
                break;
            }
            default: {
                bot.click(10 + bot.config.tier)
                break;
            }
        }
    })
}

module.exports = {
    inject
}
