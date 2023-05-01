const {loader} = require("@nxg-org/mineflayer-smooth-look");
const TWEEN = require("@tweenjs/tween.js");
const {Vec3} = require("vec3");
const Physics = require('./physics')

function inject(bot) {
    require("./astar")(bot)
    bot.loadPlugin(loader);
    bot.smoothLook.setEasing(TWEEN.Easing.Quartic.Out)
    const physics = new Physics(bot)
    const pathfind = {}
    pathfind.debug = false
    pathfind.currentPath = null
    pathfind.currentGoal = null
    pathfind.currentRadius = null

    pathfind.followPath = async function (path) {
        return new Promise((resolve) => {
            if (!path) return console.log(`No path found`)
            pathfind.currentPath = path.reverse()
            bot.once('pathfind:done', resolve)
        })
    }

    pathfind.goto = async function (pos, radius = 3, timeout = 3000) {
        if (!pos) return
        if (bot.entity.position.distanceTo(pos) < radius) return bot.clearControlStates()
        let result
        if (physics.canStraightLine([pos.floored()])) {
            result = {
                path: [pos.floored()],
                success: true
            }
        } else result = await bot.astar.pathfind(pos, bot.entity.position, radius, timeout)
        if (!result.success) return
        if (pathfind.currentGoal && !pathfind.currentGoal?.equals(pos.floored())) {
            // console.log(`Path to ${pathfind.currentGoal} interrupted`)
            pathfind.currentPath = null
            bot.emit('pathfind:done')
        }
        if (!pathfind.currentGoal?.equals(pos.floored())) {
            ticksSinceNewNode = 0
            pathfind.currentRadius = radius
            pathfind.currentGoal = pos.floored()
            return pathfind.followPath(result.path)
        }
    }

    pathfind.stop = function (emit = true) {
        if (emit) bot.emit('pathfind:done')
        pathfind.currentPath = null
        pathfind.currentGoal = null
        lastNode = null
        bot.clearControlStates()
    }

    let lastOnGroundY = 0
    let ticksSinceNewNode = 0
    let lastNode = null

    bot.on(`physicsTick`, () => {
        if (bot.entity.onGround) lastOnGroundY = bot.entity.position.y
        if (!pathfind.currentPath || !pathfind.currentPath[0]) return
        if (bot.entity.position.distanceTo(pathfind.currentGoal) < pathfind.currentRadius && bot.entity.onGround) {
            bot.emit('pathfind:done')
            pathfind.currentPath = null
            pathfind.currentGoal = null
            ticksSinceNewNode = 0
            bot.clearControlStates()
            return;
        }
        const lastOnGround = new Vec3(bot.entity.position.x, lastOnGroundY, bot.entity.position.z)
        const currentNode = pathfind.currentPath[0].offset(0.5, 0, 0.5)
        const dist = lastOnGround.distanceTo(currentNode)
        if (dist <= 0.4) {
            ticksSinceNewNode = 0
            lastNode = currentNode
            return pathfind.currentPath.shift()
        }
        if (pathfind.debug) console.log(`distance to next node: ${dist}, next node: ${currentNode}`)
        if (bot.entity.onGround) ticksSinceNewNode++
        if (ticksSinceNewNode >= 8) {
            if (pathfind.debug) console.log(`path to node ${pathfind.currentGoal} failed. recalculating...`)
            const {currentGoal, currentRadius} = pathfind
            pathfind.stop(false)
            pathfind.goto(currentGoal, currentRadius)
            return
        }
        // find the yaw needed to look at pathfind.currentPath[0].offset(0.5, 1.62, 0.5)
        const delta = currentNode.minus(bot.entity.position.offset(0, bot.entity.height, 0))
        const deltaY = currentNode.y - bot.entity.position.y
        const yaw = Math.atan2(-delta.x, -delta.z)
        // todo: check if it is a diagonal movement and set yaw accordingly
        bot.smoothLook.look(yaw, (Math.random() > 0.5 ? -Math.random() * 0.2 : Math.random() * 0.2), 100 + Math.random() * 100)
        bot.setControlState('jump', deltaY !== 0 && bot.entity.isCollidedHorizontally)
        bot.setControlState('forward', true)
        bot.setControlState('sprint', bot.entity.onGround)
        // todo: implement safewalk
    })

    bot.simplepf = pathfind
}

module.exports = inject
