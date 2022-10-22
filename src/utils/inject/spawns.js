const {sleep} = require("../time");

function injectSpawn(bot) {
    bot.spawn = {}

    bot.awaitSpawn = () => {
        return new Promise((resolve, reject) => {
            function msgStr(msg) {
                if (msg.startsWith("Couldn't warp you! Try again later. (ALREADY_IN_ISLAND_TYPE)")) {
                    bot.removeListener('messagestr', msgStr)
                    return resolve(true)
                }
                if (msg.startsWith(`You were kicked`) || msg.startsWith(`Please don't spam that command!`) || msg === "Cannot send chat message" || msg.startsWith('Something went wrong') || msg.includes('DYNAMIC') || msg === "Cannot join SkyBlock for a moment! (Queue join in cooldown)" || msg.includes('Try again later') || msg.includes('Error')) {
                    bot.removeListener('messagestr', msgStr)
                    return reject("Server skill issue")
                }
            }

            bot.once('spawn', () => {
                bot.removeListener('messagestr', msgStr)
                resolve(true)
            })
            bot.on('messagestr', msgStr)
        })
    }

    bot.simpleAwaitSpawn = () => {
        return new Promise((resolve) => {
            bot.once('spawn', resolve)
        })
    }

    bot.performSpawnAwaitedTask = (task) => {
        return new Promise(async (resolve) => {
            bot.once('spawn', resolve)
            await task()
        })
    }

    bot.spawnSafeChat = async (command, failTask) => {
        return new Promise(async (resolve) => {
            bot.chat(command)
            const res = await bot.awaitSpawn().catch(async (e) => {
                console.log(`Whoops! Something went wrong while performing ${command}! Performing failsafe!`)
                await failTask()
                resolve(await bot.spawnSafeChat(command, failTask))
            })
            if (res) {
                console.log(`Spawn successful!`)
                resolve()
            }
        })
    }
    
    bot.safeSkyblock = async () => {
        console.log(`Waiting 5000ms...`, "blue")
        await sleep(5000)
        console.log(`Going to skyblock...`, "cyan")
        await bot.spawnSafeChat('/play sb', async () => {
            console.log(`Waiting 5000ms...`, "blue")
            await sleep(5000)
            console.log(`Performing failsafe for going to skyblock...`, "yellow")
            await bot.performSpawnAwaitedTask(async () => {
                bot.chat('/l')
            })
            await bot.safeSkyblock()
        })
    }

    bot.hub = async () => {
        console.log(`Waiting 5000ms...`, "blue")
        await sleep(5000)
        console.log(`Going to island...`, "cyan")
        await bot.spawnSafeChat('/is', async () => {
            console.log(`Waiting 5000ms...`, "blue")
            await sleep(5000)
            console.log(`Performing failsafe for going to private island...`, "yellow")
            await bot.performSpawnAwaitedTask(async () => {
                bot.chat('/l')
            })
            await bot.safeSkyblock()
            await safeIsland()
        })
    }
}

module.exports = {
    injectSpawn
}
