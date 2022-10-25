const discordRPC = require('discord-rpc');
const rpc = new discordRPC.Client({transport: 'ipc'});
const axios = require("axios");
const startTimestamp = Date.now()

async function initRPC() {
    const funny = await axios.get(`https://randomuser.me/api/`).catch(async (e) => {
        return await initRPC()
    })
    const fakeIP = Math.floor(Math.random() * 255) + 1 + "." + Math.floor(Math.random() * 255) + "." + Math.floor(Math.random() * 255) + "." + Math.floor(Math.random() * 255)

    rpc.once('ready', () => {
        console.log(`RPC has been loaded!`)
        setActivity(funny.data.results[0], fakeIP);
    })

    await rpc.login({clientId: "1002360507262582865"}).catch((e) => {
        console.log(e)
        console.log(`Couldn't load RPC!`)
    })

    function setActivity(funny, fakeIP) {
        const {name, picture, location} = funny
        rpc.setActivity({
            details: `${name.first} ${name.last} - ${fakeIP}`,
            state: `${location.street.number} ${location.street.name} - ${location.state}, ${location.country}`,
            startTimestamp,
            largeImageKey: picture.large,
            largeImageText: `i fucking hate cheater`,
            smallImageKey: 'https://sky.shiiyu.moe/item/BEHEADED_HORROR',
            smallImageText: `Combat build`,
            instance: false,
            buttons: [{
                label: "Join the BinMaster Discord",
                url: "https://discord.gg/e4cp4JjpbR",
            }, {
                label: "Purchase BinMaster",
                url: "https://binmaster-bot.sellix.io/"
            }]
        });
    }
}

module.exports = {
    initRPC
}
