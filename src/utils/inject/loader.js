const fs = require("fs");

async function injector(object) {
    return new Promise((resolve) => {
        fs.readdir(`./src/utils/inject`, (_err, files) => {
            files.forEach((file) => {
                if (!file.endsWith(".js") || file === "loader.js") return;
                console.log(__dirname)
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
