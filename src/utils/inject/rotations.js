const conv = require('mineflayer/lib/conversions')
const PI = Math.PI
const PI_2 = Math.PI * 2
const randomnessYaw = 0.0009;
const randomnessPitch = 0.00005;
const intervals = {
    pitchBD: 1.2,
    yawBD: 1.5,
    pitchRD: 0.2,
    yawRD: 0.2,
};

function inject(bot) {
    function vecToRoll(point) {
        const delta = point.minus(bot.entity.position.offset(0, bot.entity.height, 0))
        const yaw = Math.atan2(-delta.x, -delta.z)
        const groundDistance = Math.sqrt(delta.x * delta.x + delta.z * delta.z)
        const pitch = Math.atan2(delta.y, groundDistance)
        const sensitivity = conv.fromNotchianPitch(0.15) // this is equal to 100% sensitivity in vanilla
        const yawChange = Math.round((yaw - bot.entity.yaw) / sensitivity) * sensitivity
        const pitchChange = Math.round((pitch - bot.entity.pitch) / sensitivity) * sensitivity
        return {
            yaw: yawChange,
            pitch: pitchChange
        }
    }

    function deltaYaw(yaw1, yaw2) {
        let dYaw = (yaw1 - yaw2) % PI_2
        if (dYaw < -PI) dYaw += PI_2
        else if (dYaw > PI) dYaw -= PI_2

        return dYaw
    }


    // bot.legitLook = async (position, force = true, height) => {
    //     if (!position) return;
    //     const {pitchBD, yawBD, pitchRD, yawRD} = intervals;
    //     const rollToCenter = vecToRoll(position.offset(0, bot.entity.onGround ? height * 0.1 : height * 0.05, 0));
    //     const dPitch = rollToCenter.pitch - bot.entity.pitch;
    //     const changeNeeded = deltaYaw(bot.entity.yaw, bot.entity.yaw + rollToCenter.yaw);
    //     const pitchChange =
    //         position.y - bot.entity.position.y >= 1.3
    //             ? dPitch / ((pitchBD + Math.random() * pitchRD) * 5) + Math.random() * randomnessPitch
    //             : dPitch / (pitchBD + Math.random() * pitchRD) + Math.random() * randomnessPitch;
    //     const yawChange =
    //         position.y - bot.entity.position.y >= 1.3
    //             ? -changeNeeded / ((yawBD + Math.random() * yawRD) * 5) + Math.random() * randomnessYaw
    //             : -changeNeeded / (yawBD + Math.random() * yawRD) + Math.random() * randomnessYaw;
    //     await bot.look(
    //         bot.entity.yaw + (yawChange >= 1 ? Math.random() * 0.3 + 0.7 : yawChange),
    //         bot.entity.pitch + (pitchChange >= 0.3 ? Math.random() * 0.15 + 0.15 : pitchChange),
    //         force
    //     );
    // };
}

module.exports = {
    inject
}
