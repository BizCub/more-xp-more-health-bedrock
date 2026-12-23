import { system, TicksPerSecond, world, type Player } from "@minecraft/server";

const levels = new Map<string, number>();
const boost = "minecraft:health_boost";
const duration = 15 * TicksPerSecond;
const maxBonusLevels = 251;

function syncHealth(player: Player) {
    const health = player.getComponent("minecraft:health");
    if (!health || health.currentValue <= 0) return;

    const level = player.level;
    const previous = levels.get(player.id);
    const amplifier = Math.min(level, maxBonusLevels) - 1;
    const active = player.getEffect(boost);
    const current = health.currentValue;
    const lowering = active && active.amplifier > amplifier
        && active.duration <= duration
        && previous !== undefined && active.amplifier === Math.min(previous, maxBonusLevels) - 1;

    if (lowering) player.removeEffect(boost);
    if (level > 0 && (lowering || !active || active.amplifier < amplifier
        || (active.amplifier === amplifier && active.duration <= 5 * TicksPerSecond))) {
        player.addEffect(boost, duration, { amplifier, showParticles: false });
        if (health.currentValue < current) {
            health.setCurrentValue(Math.min(current, health.effectiveMax));
        }
    }

    if (previous !== undefined && previous !== level) {
        player.addEffect("minecraft:regeneration", 6 * TicksPerSecond, { amplifier: 1, showParticles: false });
    }
    levels.set(player.id, level);
}

world.afterEvents.playerLeave.subscribe(({ playerId }) => levels.delete(playerId));

system.runInterval(() => {
    for (const player of world.getAllPlayers()) syncHealth(player);
}, 5);
