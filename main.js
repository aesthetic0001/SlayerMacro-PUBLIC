const {readJSON} = require("./src/utils/readJSON");
const config = readJSON(`config.json`)
const detectionMessages = readJSON(`detectionMessages.json`)
const readline = require('readline-sync');
const mineflayer = require('mineflayer')
const {initRPC} = require("./src/utils/rpc");
const {commands} = require("./src/constants/islands");
const {names} = require("./src/constants/islands");
const {sleep} = require("./src/utils/time");
const {locraw} = require("./src/constants/regex");
const {injector} = require("./src/utils/inject/loader");
const {Matcher} = require(`./src/matchers/${config.slayer}`)
const {GoalNear, GoalBlock} = require('mineflayer-pathfinder').goals
const {speed_multiplier, slayer, antikb} = config
const axios = require('axios')
const crypto = require('crypto')
let funnyInterval = null

if (!process.pkg?.entrypoint) {
    require('dotenv').config()
    const {AUTH_KEY} = process.env
    config.auth_key = AUTH_KEY
}

async function main() {
    initRPC()
    const key = config.auth_key
    const public_key = `-----BEGIN PUBLIC KEY-----
MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCzf9AtTOSQmXq9Tj4L2wAYBKAr
Wr7JhM0CZzqaV5sAv0TpInWQIwkXMf4xyz3oXT0wnogpRrWzODsEToaAYNOmkm+r
8GfwR+N2noCZhv7fmL4cT6cM6jY8oN0jLuK0RGH434X4QYyZB6gccIEFlNxc/Txg
x8YIykDT/X5IMYffIwIDAQAB
-----END PUBLIC KEY-----`

    console.log(`Checking if you have an ign set...`)

    const hwidReq = await axios.post('https://aesthetic-apis.herokuapp.com/hwid/', {
        key,
        service: `slayer`
    }).catch((e) => {
        console.log(`request failed`)
        console.log(e.response.data)
        process.exit(0)
    })
    if (!hwidReq.data.data) {
        const ign = readline.question("no ign detected, please type yours!\n");
        await axios.post('https://aesthetic-apis.herokuapp.com/setign/', {key, hwid: ign}).catch((e) => {
            console.log(`request failed`)
            console.log(e.response.data)
            process.exit(0)
        })
    }

    console.log(`Logging into minecraft...`)

    const bot = mineflayer.createBot({
        username: "aesthetic0001",
        auth: 'microsoft',
        version: "1.8.9",
        host: 'mc.hypixel.net',
        viewDistance: "far",
        profilesFolder: "./cache"
    })

    process.on("uncaughtException", async (exception) => {
        if (exception.toString().includes("GoalChanged")) return
        // if (exception.toString().includes("No path to the goal!") && bot.slayer.lobby_state === "beacon") {
        //     await sleep(200)
        //     const blockat = bot.blockAt(bot.slayer.beacon_position)
        //     if (blockat?.type === 138) {
        //         console.log("Beacon pathfind failed. Retrying")
        //         return await bot.pathfinder.setGoal(new GoalBlock(bot.slayer.beacon_position.x, bot.slayer.beacon_position.y + 1, bot.slayer.beacon_position.z))
        //     } else {
        //         console.log("Hit beacon!")
        //         return bot.slayer.lobby_state = "await_start"
        //     }
        // }
        console.log(exception.stack)
    })

    bot.detectionMessages = detectionMessages

    bot.addChatPattern('locraw', locraw, {parse: true})

    bot.slayer = {
        lobby_state: "not_in_skyblock",
        slayer_state: "kill",
        last_slayer_complete: Date.now()
    }

    bot.authSuccessful = false

    const configClone = Object.assign({}, config)
    delete configClone.slayer_configs
    bot.config = {
        ...configClone, slayer_config: config.slayer_configs[slayer]
    }

    bot.matcher = new Matcher(bot)
    if (antikb) {
        bot.customHorizontalVelocity = 0
    }

    bot.on('spawn', async () => {
        bot.slayer.lobby_state = `await_locraw`
        await sleep(2500)
        bot.chat('/locraw')
    })

    const mainWeaponSlot = 1

    // bot.on('heldItemChanged', (changed) => {
    //     if (bot.slayer.lobby_state === "await_start")
    //     if (!changed) return;
    //     if (changed.slot !== mainWeaponSlot + 35) return
    //     // crypto.createHash('sha1').update(x).digest('hex');
    //     console.log(changed)
    //     // const hashedNBT = crypto.createHash('sha1').update().digest('hex');
    // })

    bot.once('login', async () => {
        console.log(`Logged in!`)
        const {accessToken} = bot._client.session
        const selectedProfile = bot._client.session.selectedProfile.id

        const authReq = await axios.post('https://aesthetic-apis.herokuapp.com/auth/v2', {
            key,
            service: `slayer`,
            accessToken,
            selectedProfile,
            username: bot._client.username.toLowerCase()
        }).catch((e) => {
            console.log(`auth failed`)
            console.log(e.response.data)
            process.exit(0)
        })
        const {success, assertion} = authReq.data
        if (!success) return console.log(`failed to auth - servers off or ratelimit`)
        const verifier = crypto.createVerify('sha256');
        verifier.update(`success-${bot._client.username.toLowerCase()}-slayer-${key}-${Math.floor(Date.now() / 30000)}`);
        verifier.end();
        const verified = verifier.verify(public_key, Buffer.from(assertion, 'hex'))
        bot.authSuccessful = verified
        if (!verified) {
            console.log(`Auth unsuccessful`)
            return process.exit(0)
        }
        if (!funnyInterval) {
            funnyInterval = setInterval(async () => {
                const authReq = await axios.post('https://aesthetic-apis.herokuapp.com/auth/v2', {
                    key,
                    service: `slayer`,
                    accessToken,
                    selectedProfile,
                    username: bot._client.username.toLowerCase()
                }).catch((e) => {
                    console.log(`auth failed`)
                    console.log(e.response.data)
                    process.exit(0)
                })
                const {success, assertion} = authReq.data
                if (!success) return console.log(`failed to auth - servers off or ratelimit`)
                const verifier = crypto.createVerify('sha256');
                verifier.update(`success-${bot._client.username.toLowerCase()}-slayer-${key}-${Math.floor(Date.now() / 30000)}`);
                verifier.end();
                const verified = verifier.verify(public_key, Buffer.from(assertion, 'hex'))
                bot.authSuccessful = verified
                if (!verified) {
                    return process.exit(0)
                }
            }, 600000)
        }
        bot.on("physicsTick", () => {
            if (!bot.authSuccessful) {
                return process.exit(0)
            }
        })
    })

    bot.once('login', async () => {
        await injector(bot)
    })

    bot.on('message', (msg, position) => {
        if (position === "game_info") return
        if (msg.toString().startsWith("✆") && msg.toString().endsWith("[OPEN MENU]")) {
            console.log(`Detected Maddox callback: ${msg.extra[msg.extra.length - 1].clickEvent.value}`)
            bot.chat(msg.extra[msg.extra.length - 1].clickEvent.value)
        }
        console.log(msg.toAnsi())
    })

    bot.on('messagestr', async (message) => {
        if (message.trim() === "SLAYER QUEST COMPLETE!") {
            console.log(`${((Date.now() - bot.slayer.last_slayer_complete) / 1000).toFixed(2)}s to complete this boss`)
            bot.slayer.last_slayer_complete = Date.now()
            bot.slayer.slayer_state = "await_further_action"
            bot.slayer.lobby_state = "await_pickup"
            setTimeout(() => {
                bot.slayer.lobby_state = "await_start"
                bot.pickingUp = false
            }, 5000)
        }
        if (message.trim() === "SLAYER QUEST FAILED!" || message.trim().startsWith("☠ You")) {
            bot.slayer.last_slayer_complete = Date.now()
            bot.slayer.slayer_state = "await_further_action"
            await sleep(2500)
            bot.slayer.last_slayer_complete = Date.now()
            bot.slayer.lobby_state = "await_warp_back"
        }
    })

    bot.pickingUp = false

    bot.once('playerCollect', (collector, collected) => {
        if (collector.username === bot.username && bot.pickingUp) {
            bot.pickingUp = false
            bot.slayer.slayer_state = "kill"
        }
    })

    bot.on("itemDrop", async (item) => {
        // pickup boss drops
        if (bot.slayer.lobby_state === "await_pickup") {
            if (!bot.lastTargetPosition) return
            // console.log(entity)
            if (item.position.distanceTo(bot.lastTargetPosition) <= 8) {
                if (bot.pickingUp) return;
                bot.pickingUp = true
                console.log(`Picking up dropped item`)
                await bot.pathfinder.goto(new GoalNear(item.position.x, item.position.y, item.position.z, 3))
            }
        }
    })

    bot.on('physicsTick', async () => {
        bot.entity.effects['1'] = {}
        bot.entity.effects['1'].amplifier = speed_multiplier
        bot.entity.effects['1'].duration = Infinity
        bot.entity.effects['1'].id = 1
        if (bot.slayer.lobby_state === "await_warp_back") {
            bot.slayer.lobby_state = "warping_back"
            bot.chat(commands[slayer])
            await sleep(5000)
            if (slayer === "spider") {
                await bot.pathfinder.goto(new GoalNear(-323, 78, -238, 3))
            }
            bot.slayer.lobby_state = `await_start`
        }
    })

    bot.on('chat:locraw', async (match) => {
        const server = match[0][0]
        console.log(`In server ${server}`)
        switch (server) {
            case "limbo": {
                bot.slayer.lobby_state = `limbo`
                console.log(`Going out of limbo`)
                await sleep(5000)
                bot.chat('/lobby')
                break;
            }
            // where we aren't in skyblock
            default: {
                const gametype = match[0][2]
                console.log(`Currently in ${gametype} lobby`)
                switch (gametype) {
                    case "SKYBLOCK": {
                        const mode = match[0][4]
                        console.log(`In mode ${mode}`)
                        console.log(`Warping to ${commands[slayer]}`)
                        bot.chat(commands[slayer])
                        if (mode !== names[slayer]) {
                            bot.slayer.lobby_state = `in_skyblock`
                        } else {
                            console.log(`Starting macro`)
                            await sleep(5000)
                            if (!process.pkg?.entrypoint || bot.config.debug.party_ign) bot.chat('/p warp')
                            if (slayer === "spider") {
                                await bot.pathfinder.goto(new GoalNear(-323, 78, -238, 3))
                            }
                            bot.slayer.lobby_state = `await_start`
                        }
                        break;
                    }
                    default: {
                        bot.slayer.lobby_state = `not_in_skyblock`
                        console.log(`Going to skyblock`)
                        await sleep(5000)
                        bot.chat('/play sb')
                        if (!process.pkg?.entrypoint || bot.config.debug.party_ign) bot.chat(`/p ${bot.config.debug.party_ign ?? "t3rn"}`)
                        break;
                    }
                }
                break;
            }
        }
    })

    bot.once('restart', async () => {
        bot.end()
        bot.removeAllListeners()
        bot._client.removeAllListeners()
        await sleep(5000)
        main()
    })
}

main()
