"""Scrute le deploiement Vercel : attend que /signup et /login repondent 200."""
import subprocess
import sys
import time

TARGETS = [
    "https://hallam-services.vercel.app/signup",
    "https://hallam-services.vercel.app/sign-up",
    "https://hallam-services.vercel.app/login",
    "https://hallam-services.vercel.app/register",
    "https://hallam-services.vercel.app/",
]


def status(url):
    out = subprocess.run(
        ["curl.exe", "-s", "-o", "NUL", "-w", "%{http_code}", "--max-time", "25", url],
        capture_output=True,
        text=True,
    )
    return (out.stdout or "000").strip()


def main():
    deadline = time.time() + 900
    seen = {}
    while time.time() < deadline:
        line = []
        for url in TARGETS:
            code = status(url)
            seen[url] = code
            line.append("%s=%s" % (url.rsplit("/", 1)[-1] or "/", code))
        print("%s | %s" % (time.strftime("%H:%M:%S"), " ".join(line)), flush=True)
        if all(code == "200" for code in seen.values()):
            print("DEPLOY OK : toutes les routes renvoient 200", flush=True)
            return 0
        time.sleep(20)
    print("DEPLOY TIMEOUT", flush=True)
    return 1


if __name__ == "__main__":
    sys.exit(main())
