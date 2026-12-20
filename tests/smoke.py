"""Browser regression checks for a local ARCANUM server. Uses a fresh profile."""
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright


def check(browser):
    page = browser.new_page(viewport={"width": 1100, "height": 700})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    # Drive simulation steps explicitly. Keep loading and audio callbacks live.
    page.add_init_script("""
        const raf = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = f => f.name === 'loop' ? 0 : raf(f);
    """)
    page.goto("http://127.0.0.1:8000/ARCANUM.html")
    page.wait_for_function("window.ARC_READY")
    page.fill("#playername", "Liora")
    page.click("#start")
    page.evaluate("""() => {
        function check(value, label) {
            if (!value) throw Error(label);
        }
        function finish() {
            for (let i=0; i<12 && dialogOpen; i++) $('choices').firstChild.click();
            check(!dialogOpen, 'Dialog endet nicht');
        }
        function visit(role, job) {
            const npc = worldInteract.find(o => o.role===role && (job==null || o.job===job));
            talk(npc);
            finish();
        }
        finish();
        for (let i=0; i<45; i++) move(.04);
        check(completed('P00'), 'Prolog');
        visit('elder', 0);
        check(!p.visited.length, 'Vorzeitiger Besuch');
        visit('nurse');
        visit('apothecary');
        visit('nurse');
        check(completed('S01'), 'Verbände');
        visit('guardian');
        for (let job=0; job<6; job++) visit('elder', job);
        visit('elder', 0);
        visit('guardian');
        check(completed('P01') && p.flags.ritualAllowed, 'Kristall');
        Object.assign(p, dockPositions.bottom);
        mount=true;
        for (let i=0; i<63; i++) move(.04);
        check(!mount && lift, 'Gondelstart');
        for (let i=0; i<870 && lift; i++) move(.04);
        check(liftDock==='top' && dockInside(), 'Gondelankunft');
        Object.assign(p, {x:0, z:-7.5, y:79.08});
        interact();
        check(ritual, 'Ritualstart');
        ritual.start-=3;
        move(.04);
        check(completed('P02') && p.job===0 && p.xp===30, 'Konvergenz und EP');
        check(!p.inventory.some(it=>it.id.startsWith('convergence_')), 'Kristallverbrauch');
        complete('M02');
        check(!completed('M02'), 'Questreihenfolge');
        updateHUD();
        check($('skillbuttons').children.length===6, 'Aktionsleiste');
        const dummy=enemies.find(e=>e.dummy);
        Object.assign(p, {x:dummy.x, z:dummy.z+2, y:dummy.y});
        target=dummy;
        useSkill('T');
        check(cast && cast.e===dummy, 'Grundangriff');
        resolveSkill(cast.sk, dummy);
        check(p.energy>0, 'Energie');
        enterDungeon(0, true);
        check(!cast && !target && !fields.length, 'Kampfzustand');
        leaveDungeon();
        enterDungeon(0);
        finish();
        const gate = dungeon.gates[1];
        const [x,y,z] = gate.position_gltf;
        const from = {x,y,z:z+2}, to = {x,y,z:z-2};
        function activate(point) {
            Object.assign(p, {x:point.x, y:point.y, z:point.z});
            interact();
            check(point.hook.on, point.name);
        }
        const points = dungeonHooks().filter(h=>h.hook);
        points.filter(h=>h.hook.kind==='roots').forEach(activate);
        check(!gate.open && !dungeonPathClear(from,to), 'Falsche Schalter');
        const locks = points.filter(h=>h.hook.kind==='root_gate');
        activate(locks[0]);
        check(!gate.open, 'Zweiter Wurzelriegel fehlt');
        activate(locks[1]);
        check(gate.open && dungeonPathClear(from,to), 'Offener Durchgang');
        leaveDungeon();
        p.cooldowns.T=now()+120;
        p.flags.frozenUntil=999;
        check(save(), 'Speichern');
    }""")
    page.reload()
    page.wait_for_function("window.ARC_READY")
    page.click("#continue")
    assert page.evaluate("""() => p.name==='Liora' && p.job===0 &&
        p.cooldowns.T>now() && p.cooldowns.T-now()<=120 && !p.flags.frozenUntil""")
    page.keyboard.press("Escape")
    page.focus("#musvol")
    page.keyboard.press("Escape")
    assert not page.evaluate("winOpen")
    page.keyboard.press("Escape")
    page.once("dialog", lambda dialog: dialog.accept())
    with page.expect_navigation():
        page.click("#resetBtn")
    assert page.evaluate("localStorage.getItem('ARCANUM_V27')") is None
    page.wait_for_function("window.ARC_READY")
    combat = Path(__file__).with_name("combat.js").read_text(encoding="utf-8")
    pairs = page.evaluate(combat)
    assert len(pairs) == 6
    for job, boss in pairs:
        print(f"{job} gegen {boss} bestanden")
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=which("chromium"), args=["--enable-unsafe-swiftshader"]
        )
        check(browser)
        browser.close()
    print("ARCANUM Browser-Test bestanden")
