const fs = require("fs");

async function injector(object, verified) {
    if (!verified) {
        console.log("imagine trying to crack this couldnt be me")
        process.exit(0)
    }
    return new Promise((resolve) => {
        fs.readdir(`./src/utils/inject`, (_err, files) => {
            files.forEach((file) => {
                if (!file.endsWith(".js") || file === "loader.js") return;
                const {inject} = require(`./${file}`);
                inject(object)
                console.log(`${file} - injected`)
                delete require.cache[require.resolve(`./${file}`)];
            });
            resolve()
        });
    })
}

module.exports = {
    injector
}
