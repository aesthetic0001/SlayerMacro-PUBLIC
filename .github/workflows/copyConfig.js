const archiver = require('archiver');
const fs = require("fs");

async function zipDist(file) {
    return new Promise(async (resolve) => {
        const archive = archiver('zip', {zlib: {level: 9}});
        const output = fs.createWriteStream(`./${file}.zip`);
        archive.pipe(output);
        archive.file('./config.json', {name: 'config.json'});
        archive.file('./detectionMessages.json', {name: 'detectionMessages.json'});
        archive.file(`./dist/${file}`, {name: file});
        archive.on('finish', function(err) {
            console.log(`Done compressing ${file} with errors ${err}`)
            resolve()
        });
        await archive.finalize()
    })
}

;(async () => {
    const files = fs.readdirSync(`./dist`);
    for (const file of files) {
        console.log(`Zipping ${file}`)
        await zipDist(file)
    }
})()
