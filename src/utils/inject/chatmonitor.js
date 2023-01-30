const {sleep} = require("../time");
const regex = /^(?:\[.*?] )?([^:]{1,16}): (.*)/
const rng_drop_message = /(VERY RARE|CRAZY RARE|INSANE) DROP!  \(([a-zA-Z ]*)\)/

function inject(bot) {
    const on_cooldown = new Set()
    const {chat_monitor} = bot.detectionMessages
    const pool = chat_monitor
    const {
        enabled,
        respond_on_occur,
        player_near_min_dist,
        word_response_base,
        word_response_random
    } = bot.config.chat_monitor
    if (!enabled) return

    bot.blockCheck = (entity, block) => {
        const headPos = entity.position.offset(0, entity.height, 0)
        const range = headPos.distanceTo(block.position)
        const dir = block.position.offset(0.5, 0.5, 0.5).minus(headPos)
        const match = (inputBlock, iter) => {
            const intersect = iter.intersect(inputBlock.shapes, inputBlock.position)
            if (intersect) {
                return true
            }
            return block.position.equals(inputBlock.position)
        }
        const blockAtCursor = bot.world.raycast(headPos, dir.normalize(), range, match)
        return blockAtCursor && blockAtCursor.position.equals(block.position)
    }

    function calculateDelay(string, responseRate) {
        const words = string.split(" ")
        return words.length * responseRate
    }

    bot.addChatPattern('rng_drop', rng_drop_message, {parse: true})
    bot.addChatPattern('player_message', regex, {parse: true})
    bot.on("chat:rng_drop", (match) => {
        const level = match[0][0]
        const item = match[0][1]
        bot.webhook.send(`**${level} DROP! ${item}**`, `You dropped a \`${item}\`!`, `https://sky.shiiyu.moe/item/${item.toUpperCase().split(" ").join("_")}`)
    })
    bot.on('chat:player_message', async (match) => {
        if (bot.slayer.lobby_state !== "await_start") return
        const message = match[0][1].toLowerCase()
        let user = match[0][0]
        if (message.includes("macro")) {
            user = user.replace("From", "").trim()
            if (user.includes(" ")) {
                user = user.split(" ")[1]
            }
            if (on_cooldown.has(user)) {
                return console.log(`Macro accusation ignored: player ${user} has already accused you of macroing within the last minute`)
            }
            const exists = bot.players[user]
            if (!exists) {
                return console.log(`Macro accusation ignored: player ${user} not within render distance`)
            }
            const player = exists.entity
            const blockAt = bot.blockAt(bot.entity.position.offset(0, 1.62, 0))
            const playerNear = player.position.distanceTo(bot.entity.position) <= player_near_min_dist
            const playerCanSee = bot.blockCheck(player, blockAt)
            if (!message.includes("test") && (message.includes("ghost") && playerNear) || message.includes(bot._client.username.toLowerCase()) || playerCanSee) {
                if (respond_on_occur) {
                    on_cooldown.add(user)
                    setTimeout(() => {
                        on_cooldown.delete(user)
                    }, 60000 + Math.floor(Math.random() * 10000))
                    bot.webhook.send(`Macro Accusation`, `**${user}** accused you of using a macro. Message: \`${match[0][1]}\``, "", "#f8809f")
                    bot.slayer.lobby_state = "responding_to_macro"
                    const chosenMsg = pool[Math.floor(Math.random() * (pool.length))].replaceAll("%PLAYER", user)
                    await sleep(calculateDelay(chosenMsg, word_response_base + (Math.random() * word_response_random)))
                    bot.chat(`/ac ${chosenMsg}`)
                    bot.slayer.lobby_state = "await_start"
                }
            }
        }
    })
}

module.exports = {
    inject
}
