const path = require('path');
const fs = require("fs");

function readJSON(name) {
    let Path
    if (!process.pkg?.entrypoint) {
        Path = name
    } else {
        switch (process.platform) {
            case "win32": {
                Path = `${path.dirname(process.execPath)}\\${name}`
                break;
            }
            default: {
                Path = `${path.dirname(process.execPath)}/${name}`
                break;
            }
        }
    }

    return JSON.parse(fs.readFileSync(Path, 'utf-8'))
}

module.exports = {
    readJSON
}
