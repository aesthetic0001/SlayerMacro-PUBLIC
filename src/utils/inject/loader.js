// todo: plugin loader for everything

const fs = require("fs");

async function injector(object) {
    return new Promise((resolve) => {
        fs.readdir(`./src/utils/inject`, (_err, files) => {
            files.forEach((file) => {
                if (!file.endsWith(".js")) return;
                const injectable = require(`./src/utils/inject/${file}`);
                injectable.inject(object)
                console.log(`${file} - injected`, "cyan")
                delete require.cache[require.resolve(`./src/utils/inject/${file}`)];
            });
            resolve()
        });
    })
}

module.exports = {
    injector
}
