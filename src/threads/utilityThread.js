const {parentPort} = require('worker_threads')
const fs = require("fs");
const logFolder = `./logs/`
const d = new Date()
const logName = `${d.getDate()}-${(d.getMonth() + 1)}-${d.getFullYear()}-at-${d.getHours()}_${d.getMinutes()}_${d.getMilliseconds()}.txt`

parentPort.on('message', ({type, data}) => {
    switch (type) {
        case "logger": {
            if (!fs.existsSync(logFolder)) fs.mkdirSync(logFolder)
            fs.appendFileSync(logFolder + logName, data.replace(/\[\d+m/g, "") + '\n')
            break;
        }
    }
})
