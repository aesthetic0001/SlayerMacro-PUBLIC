const {Vec3} = require("vec3");
const pathfinder = require('mineflayer-pathfinder').pathfinder
const Movements = require('mineflayer-pathfinder').Movements
const {GoalNear, GoalBlock} = require('mineflayer-pathfinder').goals
const mcData = require('minecraft-data')("1.8.9")

function injectPathfinding(bot, resortLocations) {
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

    bot.pathfinding.goToResort = (blacklist) => {
        if (!bot.pathfinding.pathing) return console.log(`Attempted to path when I'm already pathing!`)
        const vec = bot.pathfinding.getClosestResort(blacklist)
        if (!vec) {
            return bot.pathfinding.goToResort([])
        }
        const {x, y, z} = vec
        bot.pathfinding.pathing = true
        bot.pathfinder.goto(new GoalNear(x, y, z, 3)).then(() => {
            let hasentity = false
            for (const entity of Object.values(bot.entities)) {
                const {mobType, position, equipment, dead} = entity
                if ((dead !== undefined && dead) || !equipment[0] || equipment[4] || !mobType || !bot.canSeeBlock(bot.blockAt(position.offset(0, 1.5, 0)))) {
                    continue
                } else {
                    hasentity = true
                    break;
                }
            }
            if (!hasentity) {
                console.log('No entity at pathfinded pos, going to next pos...')
                blacklist.push(vec)
                return pathfindToClosestResort(blacklist)
            }
            bot.pathfinding.pathing = false
        })
    }
}

module.exports = {
    injectPathfinding
}
