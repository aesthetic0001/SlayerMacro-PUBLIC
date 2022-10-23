const {Vec3} = require("vec3");

const locations = {
    "zombie": [new Vec3(-144, 56, -98),
        new Vec3(-113, 53, -121), new Vec3(-125, 42, -141),
        new Vec3(-92, 47, -103), new Vec3(-45, 57, -141), new Vec3(-99, 39, -87)],
    "wolf": [new Vec3(-367, 69, -63), new Vec3(-386, 62, -53), new Vec3(-385, 55, -96),
        new Vec3(-356, 70, -42), new Vec3(-346, 63, -1), new Vec3(-383, 51, -1),
        new Vec3(-375, 62, 21), new Vec3(-394,57, 25)]
}

module.exports = {
    locations
}
