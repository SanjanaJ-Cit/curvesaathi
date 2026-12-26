"""Records the demo video from the real app (captions are overlaid by this script)."""
import subprocess, time, glob, shutil, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
tmp = tempfile.mkdtemp()
OVER = """([t,full])=>{let d=document.getElementById('cap');if(!d){d=document.createElement('div');d.id='cap';document.body.appendChild(d)}
d.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:9;background:#020617;color:#fff;text-align:center;white-space:pre-line;line-height:1.5;'+
 (full?'top:0;display:flex;align-items:center;justify-content:center;font-size:34px;padding:0 90px':'font-size:24px;padding:22px 40px');d.textContent=t;d.hidden=!t}"""
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width":1280,"height":720}, record_video_dir=tmp, record_video_size={"width":1280,"height":720})
    pg = ctx.new_page(); pg.goto((root/"app/index.html").as_uri())
    def say(t, secs, full=False): pg.evaluate(OVER,[t,full]); time.sleep(secs)
    say("A rider on an unlit rural road at night.\nThe road bends sharply. There is no warning sign.", 7, True)
    say("In 2024, rural areas had 70.8% of India's road deaths,\nand over-speeding was linked to about 70% of crashes.\n(Road Safety Hackathon 2027, IIT Madras)", 8, True)
    say("CurveSaathi: a curve warning from nothing but a GPS track.", 5, True)
    say("The prototype running. This road is SYNTHETIC test data.", 4)
    pg.click("#demo"); say("The app reads the track and finds four sharp curves (red).", 7)
    say("Each gets a radius and an advisory speed. Yellow dot = where the warning starts.", 8)
    say("A gentle 400 m bend is correctly left unflagged.", 5)
    pg.click("#ride"); say("Simulated ride, 4x speed: warning on screen, with beep and voice in the app.", 22)
    pg.click("#csv"); say("For road agencies: export the same curves as a sign-placement list.", 6)
    pg.click("#rev"); say("Reverse the direction and the warning points are recalculated.", 7)
    say("Tested on synthetic roads of 30 to 100 m radius:\n100% of sharp curves detected with up to 5 m of GPS drift.\n\nKnown limit: with heavy GPS jitter it raises false alarms.\nNot yet tested on a real road, at night or in rain.", 10, True)
    say("Impact we will measure in a pilot:\ndrop in approach speed (85th percentile) at flagged curves,\nbefore and after.", 9, True)
    say("Next: field test on one rural stretch with a district road safety team.\n\nCurveSaathi", 8, True)
    ctx.close(); b.close()
subprocess.run(["ffmpeg","-y","-loglevel","error","-i",glob.glob(tmp+"/*.webm")[0],"-c:v","libx264","-pix_fmt","yuv420p","-movflags","+faststart",str(root/"docs/CurveSaathi_demo.mp4")],check=True)
