const {Vec3} = require("vec3");
const {performance} = require("perf_hooks");
const STRAIGHT_COST = 1
const DIAGONAL_COST = parseInt(Math.sqrt(2).toFixed(5))
const maxTimePerTick = 30
const maxDropDown = 10

class Node {
    constructor(parent, pos, g = 0, h = 0) {
        this.parent = parent
        this.pos = pos
        this.g = g
        this.h = h
        this.f = this.g + this.h
    }
}


function reversePath(end) {
    // basically you go from the end and follow the parents until you reach the start
    const path = []
    let current = end
    while (current.parent) {
        path.push(current.pos)
        current = current.parent
    }
    return path
}


function stringified() {
    return `${this.x}-${this.y}-${this.z}`
}

Vec3.prototype.stringified = stringified

function inject(bot) {
    const astar = {}
    let timeRemaining = 0

    bot.on('physicsTick', () => {
        timeRemaining = maxTimePerTick
    })

    function findLowestBlock(position) {
        let y = position.y
        while (y >= 0 && position.y - y <= maxDropDown) {
            const block = bot.blockAt(new Vec3(position.x, y, position.z))
            if (block?.type !== 0) {
                return new Vec3(position.x, y + 1, position.z)
            }
            y--
        }
        return false
    }

    // todo: allow dropping down
    astar.pathfind = async function (target, source, radius, timeout) {
        target = target.floored()
        source = source.floored()
        const t1 = performance.now()
        let visited = 0
        if (bot.simplepf.debug) console.log(`source: ${source}, target: ${target}\n`)
        const closed = new Set()
        const start = new Node(null, source)
        const open = {
            [start.pos.stringified()]: start
        }
        while (Object.keys(open).length > 0 && performance.now() - t1 < timeout) {
            if (timeRemaining <= 0) await bot.waitForTicks(1)
            const timestart = performance.now()
            if (bot.simplepf.debug) console.log(`open: ${Object.keys(open).length}, closed: ${closed.size}`)
            let current = {
                pos: null, f: 2147483647
            }
            // find the node with the lowest f
            // todo: could be optimized by using a priority queue or smth idk
            Object.values(open).forEach(node => {
                if (node.f < current.f) {
                    if (bot.simplepf.debug) console.log(`found node with lower f: ${node.pos.stringified()} with f: ${node.f}`)
                    current = node
                }
            })
            if (current.pos.distanceTo(target) <= radius) {
                // we found the target
                if (bot.simplepf.debug) console.log(`visited: ${visited} in ${(performance.now() - t1).toFixed(2)}ms`)
                return {
                    success: true, path: reversePath(current), reason: `found path`, time: performance.now() - t1
                }
            }
            if (bot.simplepf.debug) console.log(`exploring ${current.pos.stringified()} with f: ${current.f}`)
            visited++
            delete open[current.pos.stringified()]
            closed.add(current.pos.stringified())

            // suppose the node is the node that you are standing on (1 above is your position)
            for (let dx = -1; dx <= 1; dx++) {
                for (let dz = -1; dz <= 1; dz++) {
                    // cant jump if there is a block in the way
                    for (let dy = -1; dy <= (bot.blockAt(current.pos.offset(0, 3, 0))?.type !== 0 ? -1 : 1); dy++) {
                        if (dx === 0 && dz === 0) continue
                        const neighbor = new Node(current, new Vec3(current.pos.x + dx, current.pos.y + dy, current.pos.z + dz))
                        if (closed.has(neighbor.pos.stringified())) continue
                        // check whether or not the move is valid

                        // moving to a blocked node is not allowed
                        if (bot.blockAt(neighbor.pos)?.type !== 0) continue
                        // cant stand on nothing UNLESS you are trying to drop down
                        if (bot.blockAt(neighbor.pos.offset(0, -1, 0)).type === 0 && dy !== 0) continue
                        // must have two blocks above you at all times
                        if (bot.blockAt(neighbor.pos.offset(0, 1, 0)).type !== 0 || bot.blockAt(neighbor.pos.offset(0, 2, 0)).type !== 0) continue
                        // cannot move diagonally if there are blocks in the way
                        let dropdownTo = null
                        if (bot.blockAt(neighbor.pos.offset(0, -1, 0)).type === 0 && dy === 0) dropdownTo = findLowestBlock(neighbor.pos)
                        if (dx !== 0 && dz !== 0 && ((
                                bot.blockAt(neighbor.pos.offset(-dx, 2 + -dy, 0)).type !== 0
                                && bot.blockAt(neighbor.pos.offset(0, 2 + -dy, -dz)).type !== 0))
                            || (bot.blockAt(neighbor.pos.offset(-dx, 1 + -dy, 0)).type !== 0
                                && bot.blockAt(neighbor.pos.offset(0, 1 + -dy, -dz)).type !== 0)
                            || (bot.blockAt(neighbor.pos.offset(-dx, 1 - dy, 0)).type !== 0
                                && bot.blockAt(neighbor.pos.offset(0, 2 + -dy, -dz)).type !== 0)
                            || (bot.blockAt(neighbor.pos.offset(-dx, 2 + -dy, 0)).type !== 0
                                && bot.blockAt(neighbor.pos.offset(0, 1 + -dy, -dz)).type !== 0)) continue
                        // todo: think about dy and if it should be diagonal or not
                        if (dropdownTo) {
                            neighbor.pos = dropdownTo
                            if (bot.simplepf.debug) console.log(`dropping down to ${neighbor.pos.stringified()} from ${current.pos.stringified()}`)
                        }
                        // no where to drop down to
                        if (bot.blockAt(neighbor.pos.offset(0, -1, 0)).type === 0 && dy === 0 && !dropdownTo) continue
                        neighbor.g = (current.g + ((dx !== 0 && dz !== 0) ? STRAIGHT_COST : DIAGONAL_COST))
                        neighbor.h = neighbor.pos.distanceTo(target)
                        neighbor.f = neighbor.g + neighbor.h
                        if (bot.simplepf.debug) console.log(`neighbor: ${neighbor.pos.stringified()}, f: ${neighbor.f}, g: ${neighbor.g}, h: ${neighbor.h}`)
                        if (!open[neighbor.pos.stringified()]) {
                            // if (bot.simplepf.debug) console.log(`adding neighbor dx: ${dx}, dz: ${dz}`)
                            open[neighbor.pos.stringified()] = neighbor
                        }
                        // update g if needed
                        // i dont think this part is needed yet so ill do it once there are more complex paths
                        const currentNeighbor = open[neighbor.pos.stringified()]
                        if (neighbor.g < currentNeighbor.g) {
                            if (bot.simplepf.debug) console.log(`updating neighbor dx: ${dx}, dz: ${dz}`)
                            currentNeighbor.g = neighbor.g
                            currentNeighbor.f = current.g + current.h
                            currentNeighbor.parent = neighbor
                        }
                    }
                }
            }
            timeRemaining -= performance.now() - timestart
        }
        if (performance.now() - t1 > timeout) {
            return {
                success: false, path: [], reason: `timeout`, time: performance.now() - t1
            }
        }
        return {
            success: false, path: [], reason: `no path found`, time: performance.now() - t1
        }
    }

    bot.astar = astar
}

module.exports = inject
