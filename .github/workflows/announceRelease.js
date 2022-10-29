const {Webhook, MessageBuilder} = require('discord-webhook-node');
const version = require('../../version.json')
const axios = require('axios')
const FormData = require('form-data');
const fs = require("fs");
const testRelease = false
async function upload(file) {
    const formData = new FormData();
    formData.append(`file`, fs.createReadStream(file));
    formData.append(`token`, 'token_1319dd94d2bc6d9c8c93e02667195316');
    let success = true
    const res = await axios.post('https://raped.gay/u/upload', formData, {
        headers: {
            ...formData.getHeaders(), 'User-Agent': 'XBackBone/Screencloud-client'
        },
        'maxContentLength': Infinity,
        'maxBodyLength': Infinity
    }).catch(async (e) => {
        success = false
        console.log(`something went wrong`)
        console.log(e.stack)
    })

    if (success) {
        return res.data.url + `/download`
    } else {
        return await upload(file)
    }
}

async function main() {
    const description = process.argv[2]
    const linux = await upload(`./slayer-macro-linux.zip`)
    const win = await upload(`./slayer-macro-win.exe.zip`)
    const hook = new Webhook(testRelease ? "https://discord.com/api/webhooks/1004441247450152990/9Kv0v8nr-Dyfv3R7dF5f6G90SHQAx5ruDcyC9fpscroHPwvKMGrQEWSckTkclJQUaeZ-": "https://discord.com/api/webhooks/1036009267351801856/qfzsgY7kzsBcurx-h6XUbU6BHTSy6H6triUYFlsONRanwhZdrx4LUqxM62Y_hxKlpki9");
    hook.setUsername(`Slayer Macro Releases`);
    hook.setAvatar(`https://cdn.discordapp.com/attachments/859974401562378301/969413497031127181/download_2.png`);
    hook.sendEmbedded = async (title = `Release ${version.version}!`, color = `#49ffff`,) => {
        const embed = new MessageBuilder()
            .setTitle(title)
            .setFooter(`Build v${version.version}`, 'https://cdn.discordapp.com/attachments/859974401562378301/969413497031127181/download_2.png')
            .setDescription(`Release notes: ${description}\n\`Downloads\`\n\`Win64\` [(click)](${win})\n\`Linux\` [(click)](${linux})`)
            .setColor(color)
            .setTimestamp();
        await hook.send(embed);
    }

    if (testRelease) {
        await hook.send(`this is a test release. nothing has changed, just use the previous release`)
    } else {
        await hook.send(`<@&1036008930880536749> new release!`)
    }

    await hook.sendEmbedded()
    process.exit(0)
}

main()
