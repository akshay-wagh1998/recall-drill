import os, threading, functools, http.server, time, shutil, subprocess, glob
os.environ["LD_LIBRARY_PATH"] = "/tmp/libs/sysroot/usr/lib/x86_64-linux-gnu:/tmp/libs/sysroot/lib/x86_64-linux-gnu"
from playwright.sync_api import sync_playwright
import imageio_ffmpeg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8123
FRAMES = os.path.join(ROOT, "demo", "frames")
shutil.rmtree(FRAMES, ignore_errors=True); os.makedirs(FRAMES)

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
http.server.SimpleHTTPRequestHandler.log_message = lambda *a, **k: None
srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()

n = [0]
def snap(pg):
    n[0] += 1
    pg.screenshot(path=os.path.join(FRAMES, f"{n[0]:06d}.jpeg"), type="jpeg", quality=80)

def cap(pg, text):
    pg.evaluate("""(t) => {
        let d = document.getElementById('__cap');
        if (!d) { d = document.createElement('div'); d.id='__cap';
          d.style.cssText='position:fixed;left:0;right:0;bottom:0;background:rgba(10,12,24,.88);color:#fff;padding:14px 24px;font:600 20px/1.4 Segoe UI,system-ui,sans-serif;text-align:center;z-index:9999';
          document.body.appendChild(d); }
        d.textContent = t;
    }""", text)

def hold(pg, s):
    end = time.time() + s
    while time.time() < end:
        snap(pg); time.sleep(0.38)

answers = {"q02":1,"q03":2,"q04":1,"q05":2,"q06":1}

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_context(viewport={"width":1280,"height":720}).new_page()

    pg.goto(f"http://127.0.0.1:{PORT}/demo/hook.html"); hold(pg, 12)

    pg.goto(f"http://127.0.0.1:{PORT}/")
    pg.evaluate("""() => {
      const st = { cards: {}, stats: { answered:0, correct:0, streak:0, best:0, sessions:0 } };
      for (let i=7;i<=25;i++){ st.cards['q'+String(i).padStart(2,'0')] = { due: Date.now()+86400000, seen:0, right:0, wrong:0 }; }
      localStorage.setItem('recall-drill-state-v1', JSON.stringify(st));
    }""")
    pg.reload(); cap(pg, "Recall Drill: revision that targets what you get wrong."); hold(pg, 5)

    pg.click("#start"); cap(pg, "Pick an answer: instant feedback with a one-line explanation."); hold(pg, 2)

    pg.click(".opt >> nth=0"); pg.wait_for_selector(".verdict.bad")
    cap(pg, "Got it wrong? It comes back later in this same session."); hold(pg, 6); pg.click("#next"); hold(pg, 1)

    for q, idx in answers.items():
        pg.click(f".opt >> nth={idx}"); pg.wait_for_selector(".verdict.good")
        cap(pg, "A correct answer reschedules the question +3 days." if q=="q02" else "Streaks keep you coming back.")
        hold(pg, 4.2); pg.click("#next"); hold(pg, .9)

    pg.wait_for_selector(".q")
    cap(pg, "The miss is back: a second chance while it's still fresh."); hold(pg, 2.5)
    pg.click(".opt >> nth=2"); pg.wait_for_selector(".verdict.good")
    cap(pg, "Nailed it. Now it's scheduled 3 days out."); hold(pg, 5.5); pg.click("#next"); hold(pg, 1)

    pg.wait_for_selector(".panel")
    cap(pg, "Session summary: streak and accuracy update live."); hold(pg, 5)

    pg.reload(); pg.wait_for_selector(".panel")
    cap(pg, "Reload the page: progress persists. Correct answers reschedule +3 days."); hold(pg, 8)

    pg.goto(f"http://127.0.0.1:{PORT}/demo/build.html")
    pg.wait_for_function("document.getElementById('c').textContent.length > 100")
    cap(pg, "Plain HTML/CSS/JS, no framework. Built with the Devpost Learn Skill Pack. Planning docs in devpost/.")
    hold(pg, 11)

    pg.goto(f"http://127.0.0.1:{PORT}/demo/close.html"); hold(pg, 10)
    b.close()
srv.shutdown()

out = os.path.join(ROOT, "demo", "recall-drill-demo.mp4")
ff = imageio_ffmpeg.get_ffmpeg_exe()
r = subprocess.run([ff, "-y", "-framerate", "2.5", "-i", os.path.join(FRAMES, "%06d.jpeg"),
                    "-c:v", "libx264", "-preset", "medium", "-crf", "23",
                    "-pix_fmt", "yuv420p", "-r", "30", out], capture_output=True, text=True)
print("ffmpeg exit", r.returncode)
dur = [l for l in r.stderr.splitlines() if "Duration" in l]
print(dur[0].strip() if dur else "?")
if r.returncode == 0:
    print("MP4:", out, os.path.getsize(out), "bytes")
    shutil.rmtree(FRAMES, ignore_errors=True)
else:
    print(r.stderr[-600:])
