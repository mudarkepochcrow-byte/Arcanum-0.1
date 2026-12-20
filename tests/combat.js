// Evaluated in a disposable Playwright page. The smoke test drives frames explicitly.
() => {
    function check(ok, context) {
        if (!ok) throw Error(context);
    }

    $('start').click();
    for (let i=0; dialogOpen && i<12; i++) dialogNext();
    check(completed('P00'), 'Prolog');
    for (let i=0; i<45; i++) move(.04);
    previewMode=true;
    audioOn=false;

    // Advance skills, enemies and hits at a fixed 25 Hz without GPU waits.
    let ms=performance.now();
    performance.now=()=>ms;
    drawWorld=()=>{};
    const paintHUD=updateHUD;
    updateHUD=()=>{};
    const dummy=enemies.find(o=>o.dummy);
    const results=[];

    function fight(enemy) {
        Object.assign(p, {x:enemy.x, y:enemy.y, z:enemy.z+4});
        target=enemy;
        const ultimate=SK.find(s=>s.job===jobs[p.job] && s.key==='Q');
        for (let frame=0; frame<2500; frame++) {
            if (!cast) {
                const ready=p.energy>=ultimate.cost && !(p.cooldowns.Q>now());
                useSkill(ready?'Q':'T');
            }
            ms+=40;
            loop(ms);
            check($('fatal').classList.contains('hidden'), $('fataltext').textContent);
            check(Number.isFinite(p.hp) && Number.isFinite(enemy.hp), enemy.name);
            check(dist(p,enemy)<20, 'Wiederbelebung im Kampf gegen '+enemy.name);
            if (enemy.dead) return;
        }
        throw Error('Zeitlimit im Kampf gegen '+enemy.name);
    }

    for (let job=0; job<6; job++) {
        const fortress=job===5;
        p.job=job;
        p.level=fortress?10:10*(job+1);
        p.maxHP=120+16*p.level;
        p.hp=p.maxHP;
        p.xp=0;
        setGear(jobGear('AR',p.level), jobGear('WA',p.level));
        paintHUD();
        check($('skillbuttons').children.length===6, jobs[job]);

        Object.assign(p, {x:dummy.x, y:dummy.y, z:dummy.z+2});
        target=dummy;
        const skills=SK.filter(s=>s.job===jobs[job]);
        check(skills.length===6, jobs[job]);
        p.cooldowns={};
        for (const skill of skills) {
            check(loaded.get('PLAYER').anims.has(skill.animation), skill.animation);
            p.energy=100;
            useSkill(skill.key);
            check(cast?.sk===skill && p.energy===100-skill.cost, skill.name);
            resolveSkill(skill,cast.e);
            cast=null;
            useSkill(skill.key);
            check(!cast, 'Abklingzeit '+skill.name);
        }

        // Use normal damage, resource generation and cooldowns for the fight.
        p.energy=0;
        p.cooldowns={};
        const portal=worldInteract.find(o=>fortress?o.role==='legacyPortal':
            o.role==='portal' && o.zone===job);
        Object.assign(p, {x:portal.x, y:portal.y, z:portal.z});
        talk(portal);
        check(dungeon && !cast && !nodes.length && !imprint, 'Eintritt '+portal.name);
        for (const point of dungeonHooks().filter(o=>o.hook)) {
            Object.assign(p, {x:point.x, y:point.y, z:point.z});
            interact();
            check(point.hook.on, point.name);
        }
        if (fortress) {
            for (const guard of dungeon.enemies.filter(e=>!e.boss)) fight(guard);
        }
        check(dungeon.gates.every(g=>g.open), 'Sperren '+portal.name);
        const boss=dungeon.enemies.find(o=>o.boss);
        fight(boss);
        check(dungeon.clear && boss.bossCount>0, boss.name);
        check(p.inventory.some(it=>it.id==='relic_'+boss.id), 'Beute '+boss.name);
        results.push([jobs[job],boss.name]);
        const exit=dungeonHooks().find(o=>o.role==='exit');
        Object.assign(p, {x:exit.x, y:exit.y, z:exit.z});
        interact();
        check(!dungeon && dist(p,portal)<9, 'Rückkehr '+portal.name);
    }
    return results;
}
