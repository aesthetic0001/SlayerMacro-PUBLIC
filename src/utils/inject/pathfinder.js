const {heights} = require("../../constants/lookHeights");
const {weights} = require("../../constants/weights");
const {locations} = require("../../constants/locations");
const {once} = require('events')
const movement = require("mineflayer-movement")
const {
    ProximityHeuristic,
    ConformityHeuristic,
    DistanceHeuristic,
    DangerHeuristic
} = movement.heuristics

function inject(bot) {
    const resortLocations = locations[bot.config.slayer]
    const {yAxisDelta, yAxisMultiplier} = weights[bot.config.slayer]

    bot.pathfinding = {}
    bot.pathfinding.pathing = false

    // bot.loadPlugin(pathfinder)
    // bot.defaultMove = new Movements(bot, mcData)
    // bot.defaultMove.canDig = false
    // bot.defaultMove.parkour = true
    // bot.defaultMove.allowParkour = true
    // bot.defaultMove.scafoldingBlocks = []
    // bot.defaultMove.allowFreeMotion = true
    // bot.pathfinder.thinkTimeout = 5000
    // bot.pathfinder.tickTimeout = 40
    // bot.pathfinder.setMovements(bot.defaultMove)

    const plugin = movement.getPlugin(
        new ProximityHeuristic(1),
        new ConformityHeuristic(0.5),
        new DistanceHeuristic(3, 3, 5),
        new DangerHeuristic(1, 3, 10, 0.3)
    )

    bot.loadPlugin(plugin)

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
        // const {x, y, z} = vec
        bot.pathfinding.pathing = vec
        // await bot.pathfinder.goto(new GoalNear(x, y, z, 3))
        await once(bot, "arrive")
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
            // bot.pathfinder.setGoal(null)
            bot.target = null
            return
        }
        bot.entity.effects['1'] = {}
        bot.entity.effects['1'].amplifier = 9
        bot.entity.effects['1'].duration = Infinity
        bot.entity.effects['1'].id = 1
        bot.target = bot.matcher.nearest()
        if (!bot.target && bot.slayer.slayer_state === "boss") {
            bot.clearControlStates()
            bot.pathfinding.pathing = false
        }
        if (!bot.target) {
            return bot.movement.steer(bot.pathfinding.getClosestResort(), 16, false)
        }
        if (!bot.target.isVisible) {
            bot.movement.steer(bot.target.position, 16, false)
        } else {
            bot.lookAt(bot.target.position.offset(0, heights[bot.config.slayer] * 0.5, 0), true)
        }
        bot.setControlState("jump", bot.entity.isCollidedHorizontally)
        if (bot.entity.position.distanceTo(bot.target.position) >= 2) {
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
