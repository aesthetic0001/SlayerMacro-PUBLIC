const {heights} = require("../../constants/lookHeights");
const {weights} = require("../../constants/weights");
const {locations} = require("../../constants/locations");
const pathfinder = require('mineflayer-pathfinder').pathfinder
const Movements = require('mineflayer-pathfinder').Movements
const {GoalNear} = require('mineflayer-pathfinder').goals
const mcData = require('minecraft-data')("1.8.9")

function inject(bot) {
    const resortLocations = locations[bot.config.slayer]
    const {yAxisDelta, yAxisMultiplier} = weights[bot.config.slayer]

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
        const closest = {
            cost: Infinity,
            position: null
        }
        resortLocations.forEach((position) => {
            if (bot.entity.position.xzDistanceTo(position) <= 20) return
            if (blacklistPos.includes(position)) return console.log('In blacklisted positions')
            const initialCost = bot.entity.position.distanceTo(position)
            const yAxisAddition = Math.abs(bot.lastGroundY - position.y) > yAxisDelta ? Math.abs(bot.lastGroundY - position.y) * yAxisMultiplier : 1
            const cost = initialCost * yAxisAddition
            if (cost < closest.cost) {
                closest.cost = cost
                closest.position = position
            }
        })
        return closest.position
    }

    bot.pathfinding.goToResort = async (blacklist = []) => {
        if (!bot.pathfinding.pathing) return console.log(`Attempted to path when I'm already pathing!`)
        const vec = bot.pathfinding.getClosestResort(blacklist)
        if (!vec) {
            return bot.pathfinding.goToResort()
        }
        const {x, y, z} = vec
        bot.pathfinding.pathing = true
        await bot.pathfinder.goto(new GoalNear(x, y, z, 3))
        for (const entity of Object.values(bot.entities)) {
            if (bot.matcher.match(entity)) return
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
        if (bot.slayer.lobby_state !== "await_start" || bot.handlingMaddox) {
            bot.clearControlStates()
            bot.pathfinding.pathing = false
            bot.pathfinder.setGoal(null)
            bot.target = null
            return
        }
        bot.entity.effects['1'] = {}
        bot.entity.effects['1'].amplifier = 9
        bot.entity.effects['1'].duration = Infinity
        bot.entity.effects['1'].id = 1
        bot.target = bot.matcher.nearest()
        if (!bot.target && !bot.pathfinding.pathing && bot.slayer.slayer_state === "kill") {
            bot.pathfinding.pathing = true
            return bot.pathfinding.goToResort()
        }
        if (!bot.target && bot.slayer.slayer_state === "boss") {
            bot.clearControlStates()
            bot.pathfinding.pathing = false
            bot.pathfinder.setGoal(null)
            return
        }
        if (!bot.target) return
        bot.pathfinding.pathing = false
        // todo: add a stuck check
        bot.setControlState("jump", bot.entity.isCollidedHorizontally)
        bot.pathfinder.setGoal(null)
        bot.lookAt(bot.target.position.offset(0, heights[bot.config.slayer] * 0.5, 0), true)
        if (bot.entity.position.distanceTo(bot.target.position) >= 3) {
            bot.setControlState('forward', true)
            bot.setControlState('sprint', true)
        } else {
            bot.setControlState('sprint', false)
            bot.setControlState('forward', false)
        }
    })
}

module.exports = {
    inject
}
