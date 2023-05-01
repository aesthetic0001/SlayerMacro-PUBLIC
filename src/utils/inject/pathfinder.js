const {heights} = require("../../constants/lookHeights");
const {weights} = require("../../constants/weights");
const {locations} = require("../../constants/locations");
const {modes} = require("../../constants/pathfindModes");
const {once} = require('events')
const movement = require("mineflayer-movement")
const {sleep} = require("../time");
const {Vec3} = require("vec3");
const pathfinder = require('mineflayer-pathfinder').pathfinder
const Movements = require('mineflayer-pathfinder').Movements
const {GoalNear, GoalFollow} = require('mineflayer-pathfinder').goals
const {loader} = require("@nxg-org/mineflayer-smooth-look");
const TWEEN = require("@tweenjs/tween.js");

let nextDirection = "left"
let summonedSouls = false
let stuckTicks = 0
let collisionTicks = 0
let placedOrb = false

function inject(bot) {
    const resortLocations = locations[bot.config.slayer]
    const {yAxisDelta, yAxisMultiplier} = weights[bot.config.slayer]

    bot.loadPlugin(loader);
    bot.smoothLook.setEasing(TWEEN.Easing.Quartic.Out)

    const mode = modes[bot.config.slayer]

    console.log(`Using ${mode} as the pathfinding agent`)

    bot.pathfinding = {}
    bot.pathfinding.pathing = false

    const mcData = require('minecraft-data')("1.8.9")
    bot.loadPlugin(pathfinder)
    bot.defaultMove = new Movements(bot, mcData)
    bot.defaultMove.canDig = false
    bot.defaultMove.allowParkour = false
    bot.defaultMove.scafoldingBlocks = []
    bot.defaultMove.allowFreeMotion = true
    bot.defaultMove.blocksToAvoid.add(171)
    bot.pathfinder.thinkTimeout = 30000
    bot.pathfinder.tickTimeout = 40
    bot.pathfinder.maxDropDown = 20
    bot.pathfinder.setMovements(bot.defaultMove)

    switch (mode) {
        case "mf-m": {
            bot.loadPlugin(movement.plugin)
            const { Default } = bot.movement.goals
            bot.movement.setGoal(Default)
            break;
        }
        case "mf-sp": {
            require('../simplepathfind/pathfind')(bot)
            break;
        }
    }

    bot.pathfinding.getClosestResort = (blacklistPos = []) => {
        const closest = {
            cost: Infinity,
            position: null
        }
        resortLocations.forEach((position) => {
            if (bot.entity.position.xzDistanceTo(position) <= 20) return
            if (blacklistPos.includes(position)) return console.log('In blacklisted positions')
            const initialCost = bot.entity.position.xzDistanceTo(position)
            const yAxisAddition = Math.abs(bot.lastGroundY - position.y) > yAxisDelta ? Math.abs(bot.lastGroundY - position.y) * yAxisMultiplier : 1
            const cost = initialCost * yAxisAddition
            if (cost < closest.cost) {
                closest.cost = cost
                closest.position = position
            }
        })
        return closest.position
    }

    let aotv_attempts = 0
    let aotving = false

    bot.on("physicsTick", async () => {
        if (aotving) return bot.lookAt(bot.slayer.beacon_position, true)
        if (bot.slayer.lobby_state === "beacon" && bot.slayer.beacon_position && (aotv_attempts < 8 || bot.entity.position.distanceTo(bot.slayer.beacon_position) <= 5)) {
            if (bot.config.slayer_config.aotv_slot) {
                if (bot.canSeeBlock(bot.blockAt(bot.slayer.beacon_position))) {
                    aotving = true
                    console.log("Beacon in sight - aotving")
                    bot.pathfinder.setGoal(null)
                    bot.setControlState("sneak", true)
                    await bot.lookAt(bot.slayer.beacon_position.offset(0, 0.2, 0), true)
                    await sleep(50)
                    bot.silentUse(bot.config.slayer_config.aotv_slot - 1)
                    aotv_attempts++
                    aotving = false
                }
            }
        }
    })

    bot.pathfinding.goToResort = async (blacklist = []) => {
        console.log("resort")
        if (!bot.pathfinding.pathing) return console.log(`Attempted to path when I'm already pathing!`)
        const vec = bot.pathfinding.getClosestResort(blacklist)
        if (!vec) {
            return bot.pathfinding.goToResort()
        }
        bot.pathfinding.pathing = vec
        await once(bot, "arrive")
        for (const entity of Object.values(bot.entities)) {
            if (bot.matcher.match(entity)) return
        }
        console.log('No entity at pathfinded pos, going to next pos...')
        blacklist.push(vec)
        bot.pathfinding.pathing = false
        return bot.pathfinding.goToResort(blacklist)
    }

    if (bot.config.slayer === "enderman") {
        bot.awaitBeacon = async (beacon) => {
            if (bot.slayer.lobby_state !== "beacon") return
            console.log(`Pathing to ${beacon.x} ${beacon.y} ${beacon.z}`)
            await bot.pathfinder.goto(new GoalNear(beacon.x, beacon.y + 1, beacon.z, 1)).catch(async (e) => {
                console.log(e.toString())
            })
            return bot.awaitBeacon(beacon)
        }

        bot.world.on('blockUpdate', async (oldBlock, newBlock) => {
            if (oldBlock?.type === 138 && newBlock?.type !== 138 && bot.slayer.beacon_position) {
                console.log(oldBlock.position, bot.slayer.beacon_position)
                if (oldBlock.position.equals(bot.slayer.beacon_position)) {
                    console.log("Beacon got hit!")
                    bot.pathfinder.setGoal(null)
                    bot.slayer.lobby_state = "await_start"
                    bot.viewer.erase('beacon')
                }
            }
            if (bot.slayer.lobby_state !== "await_start" || bot.slayer.slayer_state !== "boss") return
            if (newBlock?.type === 138) {
                if (newBlock.position.distanceTo(new Vec3(bot.entity.position.x, bot.lastGroundY, bot.entity.position.z)) >= 15) return
                bot.viewer.drawLine('beacon', [newBlock.position, newBlock.position.offset(0, 5, 0)], 'aqua')
                setTimeout(() => {
                    bot.viewer.erase('beacon')
                }, 10000)
                bot.slayer.lobby_state = "beacon"
                aotv_attempts = 0
                bot.slayer.beacon_position = newBlock.position
                bot.aura(false)
                bot.clearControlStates()
                bot.pathfinder.setGoal(null)
                await bot.awaitBeacon(newBlock.position)
            }
        })
    }

    bot.on('messagestr', (msg) => {
        if (msg.startsWith("The Seraph")) {
            summonedSouls = false
        }
    })

    bot.lastTargetPosition = null

    bot.on('physicsTick', async () => {
        if (bot.entity.onGround) {
            bot.lastGroundY = bot.entity.position.y
        }
        if (bot.slayer.slayer_state === "boss") {
            const nametag = bot.matcher.locate_boss_nametag()
            if (nametag) {
                bot.lastTargetPosition = nametag
            }
        } else {
            bot.setControlState('back', false)
        }
        if (bot.slayer.lobby_state !== "await_start" || bot.handlingMaddox) {
            if (bot.slayer.lobby_state !== "beacon") {
                bot.clearControlStates()
                bot.pathfinding.pathing = false
                bot.target = null
            }
            return
        }
        bot.target = bot.matcher.nearest()
        if (!bot.target) {
            switch (bot.slayer.slayer_state) {
                case "boss": {
                    if (bot.config.carrier_mode.enabled) {
                        const toBeCarried = bot.nearestEntity((entity) => {
                            if (entity.username.toLowerCase() === bot.config.carrier_mode.carry_ign) {
                                return true
                            }
                            return true
                        })
                        if (!toBeCarried) return
                        return bot.pathfinding.setGoal(new GoalFollow(toBeCarried, 1))
                    }
                    bot.clearControlStates()
                    if (mode === "mf-p") bot.pathfinder.setGoal(null)
                    bot.pathfinding.pathing = false
                    return
                }
                case "kill": {
                    const closestResort = bot.pathfinding.getClosestResort()
                    switch (mode) {
                        case "mf-p": {
                            if (!closestResort) return
                            const {x, y, z} = closestResort
                            return bot.pathfinder.setGoal(new GoalNear(x, y, z, 3))
                        }
                        case "mf-m": {
                            bot.movement.heuristic.get('proximity')
                                .target(closestResort)
                            // move towards the nearest entity
                            const yaw = bot.movement.getYaw(240, 15, 1)
                            return bot.smoothLook.look(yaw, bot.entity.pitch, 500 + Math.random() * 500)
                        }
                    }
                    return
                }
                default: {
                    return
                }
            }
        }
        if (!bot.target.isVisible && bot.target.position.distanceTo(bot.entity.position) > 3.5) {
            switch (mode) {
                case "mf-p": {
                    const {x, y, z} = bot.target.position
                    bot.pathfinder.setGoal(new GoalNear(x, y, z, 1))
                    break;
                }
                case "mf-m": {
                    // todo: add aliveticks. if its too high use pathfinder instead of movement. distance check not always good
                    if (bot.target.position.distanceTo(bot.entity.position) > 20) {
                        const {x, y, z} = bot.target.position
                        bot.pathfinder.setGoal(new GoalNear(x, y, z, 1))
                    } else {
                        bot.pathfinder.setGoal(null)
                        bot.movement.heuristic.get('proximity')
                            .target(bot.target.position)
                        const yaw = bot.movement.getYaw(240, 15, 1)
                        bot.smoothLook.look(yaw, (Math.random() > 0.5 ? -Math.random() * 0.2 : Math.random() * 0.2), 150 + Math.random() * 350)
                    }
                    break;
                }
                case "mf-sp": {
                    bot.simplepf.goto(bot.target.position, 2)
                    break
                }
            }
        } else {
            if (mode === "mf-p") bot.pathfinder.setGoal(null)
            if (mode === "mf-sp") bot.simplepf.stop()
            bot.smoothLook.lookAt(bot.target.position.offset(0, heights[bot.config.slayer] * 0.5, 0), 350 + Math.random() * 350)
        }
        if (bot.config.slayer === "enderman") {
            bot.setControlState("sneak", bot.entity.position.xzDistanceTo(bot.target.position) <= 5 && Math.abs(bot.entity.position.y - bot.target.position.y) <= 5)
        }
        if (bot.entity.isCollidedHorizontally || bot.blockAt(bot.entity.position)?.name.includes("water")) stuckTicks++
        else stuckTicks = 0
        if (stuckTicks >= 5) {
            bot.setControlState("jump", true)
            stuckTicks = 0
        } else bot.setControlState("jump", false)
        if (bot.entity.isCollidedVertically) {
            collisionTicks++
        } else {
            collisionTicks = 0
        }
        if (collisionTicks >= 10) {
            nextDirection = nextDirection === "left" ? "right" : "left"
            collisionTicks = 0
        }
        if (bot.config.slayer !== "enderman" || bot.slayer.slayer_state !== "boss") {
            bot.aura(true)
        }
        if (bot.slayer.slayer_state === "boss" && (bot.target.isVisible || bot.entity.position.distanceTo(bot.target.position) <= 10)) {
            const bossPhase = bot.matcher.locate_phase()
            switch (bossPhase) {
                case "damage": {
                    placedOrb = false
                    bot.aura(true)
                    bot.setControlState('jump', false)
                    bot.setControlState(nextDirection === "left" ? "right" : "left", false)
                    bot.setControlState(nextDirection, true)
                    if (bot.entity.position.distanceTo(bot.target.position) <= 1) {
                        bot.setControlState("sneak", true)
                        bot.setControlState("back", true)
                    } else if (bot.entity.position.distanceTo(bot.target.position) <= 2) {
                        bot.setControlState("sneak", true)
                    } else if (bot.entity.position.distanceTo(bot.target.position) >= 3.5) {
                        bot.setControlState(nextDirection, true)
                        bot.setControlState('forward', true)
                        bot.setControlState('sprint', true)
                        bot.setControlState("sneak", true)
                    } else {
                        bot.setControlState("back", false)
                        bot.setControlState('forward', false)
                        bot.setControlState('sprint', false)
                        bot.setControlState("sneak", false)
                    }
                    break;
                }
                case "laser": {
                    placedOrb = false
                    bot.aura(false)
                    bot.clearControlStates()
                    bot.setControlState('sneak', true)
                    if (bot.entity.position.distanceTo(bot.target.position) <= 1) {
                        bot.setControlState("sneak", false)
                        bot.setControlState("back", true)
                    } else if (bot.entity.position.distanceTo(bot.target.position) <= 3) {
                        bot.setControlState('back', true)
                    } else if (bot.entity.position.distanceTo(bot.target.position) >= 5) {
                        bot.setControlState('forward', true)
                        bot.setControlState('sprint', true)
                    } else {
                        bot.setControlState('jump', true)
                        bot.setControlState("back", false)
                        bot.setControlState('forward', false)
                        bot.setControlState('sprint', false)
                    }
                    break;
                }
                case "hits": {
                    if (bot.config.slayer_config.soul_slot) {
                        bot.aura(false)
                        bot.setControlState('sneak', false)
                        if (summonedSouls || (bot.mana.cur / bot.mana.max) <= 0.3) {
                            setTimeout(() => {
                                bot.setControlState(nextDirection, true)
                                bot.setControlState("back", bot.entity.position.distanceTo(bot.target.position) <= 6)
                            }, 500)
                        } else {
                            if (bot.entity.position.distanceTo(bot.target.position) >= 1) {
                                bot.setControlState("sneak", false)
                                bot.setControlState("back", true)
                            } else {
                                console.log("Summoning souls!")
                                bot.silentUse(bot.config.slayer_config.soul_slot - 1)
                                bot.setControlState('forward', false)
                                bot.setControlState('sprint', false)
                                summonedSouls = true
                            }
                        }
                    } else {
                        bot.aura(true)
                        bot.setControlState('jump', false)
                        bot.setControlState(nextDirection === "left" ? "right" : "left", false)
                        bot.setControlState(nextDirection, true)
                        if (bot.entity.position.distanceTo(bot.target.position) <= 1) {
                            bot.setControlState("back", false)
                            bot.setControlState('forward', true)
                            bot.setControlState('sprint', true)
                        } else if (bot.entity.position.distanceTo(bot.target.position) <= 3) {
                            bot.setControlState('back', true)
                        } else if (bot.entity.position.distanceTo(bot.target.position) >= 3.5) {
                            bot.setControlState(nextDirection, true)
                            bot.setControlState('forward', true)
                            bot.setControlState('sprint', true)
                        } else {
                            bot.setControlState("back", false)
                            bot.setControlState('forward', false)
                            bot.setControlState('sprint', false)
                        }
                    }
                    break;
                }
            }
        } else {
            if (mode === "mf-m" || bot.target.isVisible) {
                if (bot.entity.position.distanceTo(bot.target.position) >= 3) {
                    bot.setControlState('forward', true)
                    bot.setControlState('sprint', true)
                } else {
                    bot.setControlState('sprint', false)
                    bot.setControlState('forward', false)
                }
            }
        }
    })
}

module.exports = {
    inject
}
