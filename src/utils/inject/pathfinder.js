const {locations} = require("../../constants/locations");
const pathfinder = require('mineflayer-pathfinder').pathfinder
const Movements = require('mineflayer-pathfinder').Movements
const {GoalNear} = require('mineflayer-pathfinder').goals
const mcData = require('minecraft-data')("1.8.9")

function inject(bot, entityMatcher) {
    const resortLocations = locations[bot.config.slayer]
    bot.pathfinding = {}
    bot.pathfinding.pathing = false

    bot.loadPlugin(pathfinder)
    bot.defaultMove = new Movements(bot, mcData)
    bot.defaultMove.canDig = false
    bot.defaultMove.parkour = false
    bot.defaultMove.allowParkour = false
    bot.defaultMove.scafoldingBlocks = []
    bot.defaultMove.allowFreeMotion = true
    bot.pathfinder.thinkTimeout = 5000
    bot.pathfinder.tickTimeout = 40
    bot.pathfinder.setMovements(bot.defaultMove)

    bot.pathfinding.getClosestResort = (blacklistPos = []) => {
        let closest = {
            cost: 9999999,
            position: null
        }
        resortLocations.forEach((position) => {
            if (bot.entity.position.xzDistanceTo(position) <= 15) return
            if (blacklistPos.includes(position)) return console.log('in blacklisted positions')
            const initialCost = bot.entity.position.distanceTo(position)
            const yAxisAddition = Math.abs(bot.lastGroundY - position.y) > 4 ? Math.abs(bot.entity.position.y - position.y) * 12 : 1
            const cost = initialCost * yAxisAddition
            if (cost < closest.cost) {
                closest.cost = cost
                closest.position = position
            }
        })
        return closest.position
    }

    bot.pathfinding.goToResort = async (blacklist) => {
        if (!bot.pathfinding.pathing) return console.log(`Attempted to path when I'm already pathing!`)
        const vec = bot.pathfinding.getClosestResort(blacklist)
        if (!vec) {
            return bot.pathfinding.goToResort([])
        }
        const {x, y, z} = vec
        bot.pathfinding.pathing = true
        await bot.pathfinder.goto(new GoalNear(x, y, z, 3))
        for (const entity of Object.values(bot.entities)) {
            if (entityMatcher(entity)) return
        }
        console.log('No entity at pathfinded pos, going to next pos...')
        blacklist.push(vec)
        bot.pathfinding.pathing = false
        return bot.pathfinding.goToResort(blacklist)
    }

    bot.on('physicsTick', async () => {
        if (bot.entity.onGround) {
            bot.lastGroundY = bot.entity.position.y
        }
    })
}

module.exports = {
    inject
}
