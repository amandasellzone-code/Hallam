#!/usr/bin/env python
"""Reconstruit la page vitrine (landing.html / index.html) a partir de la
reference live https://hallam.agency/creative-agency/.

Objectif : un rendu identique a la reference.
  - CSS / JS / polices servies en local (dossier showcase-assets)
  - images conservees en URL absolue sur hallam.agency (mediatheque WordPress)
  - suppression du script anti-bot Cloudflare (artefact de l'hebergeur, pas du design)
"""
from __future__ import annotations

import hashlib
import io
import os
import re
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND = os.path.join(ROOT, "frontend")
PUBLIC = os.path.join(FRONTEND, "public")
ASSETS = os.path.join(PUBLIC, "showcase-assets")
REFERENCE_URL = "https://hallam.agency/creative-agency/"
THEME = "https://hallam.agency/wp-content/themes/hallam2022/dist/assets/"

# CSS/JS du theme -> copie locale (octet pour octet identique a la source)
CSS_MAP = {
    "css/app.css": "css/app.css",
    "css/app-footer.css": "css/app-footer.css",
    "blocks/block-accordion.css": "css/block-accordion.css",
    "blocks/block-columns.css": "css/block-columns.css",
    "blocks/block-content-image.css": "css/block-content-image.css",
    "blocks/block-intro-text-columns.css": "css/block-intro-text-columns.css",
    "blocks/block-relationship-case-study.css": "css/block-relationship-case-study.css",
    "blocks/block-relationship.css": "css/block-relationship.css",
    "blocks/block-signposts.css": "css/block-signposts.css",
    "js/app.js": "js/app.js",
}

FONTS = [
    "Inter-Bold.woff2",
    "Inter-Regular.woff2",
    "Inter-SemiBold.woff2",
    "Segment-SemiBold.woff2",
]

# Bloc de boutons d'authentification ajoute dans la top bar du theme.
# Le design de la reference (bouton "Let's talk") est conserve tel quel.
AUTH_CSS = """
<style id="hallam-auth-buttons">
/* Hallam - parcours Sign up / Log in (rajoutes sans modifier le design de reference) */
.top-bar__auth-buttons {
	display: inline-flex;
	align-items: center;
	gap: 14px;
	margin: 0 14px 0 0;
}
.hallam-auth-login {
	color: #ffffff !important;
	font-size: 1rem;
	font-weight: 600;
	text-decoration: none;
	white-space: nowrap;
	padding: 0.5rem 0;
	background: none;
	border: 0;
	cursor: pointer;
}
.hallam-auth-login:hover {
	color: #06f !important;
}
.btn-hallam-signup {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	padding: 8px 18px;
	border-radius: 9999px;
	font-size: 0.875rem;
	font-weight: 600;
	text-decoration: none;
	transition: all 0.25s ease;
	cursor: pointer;
	line-height: 1.2;
	white-space: nowrap;
	margin: 0;
	color: #0b0c10 !important;
	background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%) !important;
	border: 1.5px solid transparent;
	box-shadow: 0 4px 14px rgba(0, 242, 254, 0.35);
}
.btn-hallam-signup:hover {
	background: linear-gradient(135deg, #3aa0fd 0%, #00d7e2 100%) !important;
	color: #000000 !important;
	box-shadow: 0 6px 20px rgba(0, 242, 254, 0.5);
	transform: translateY(-1px);
}
/* l'en-tete du theme passe en fond clair au survol : le lien suit */
.site-header:hover .hallam-auth-login {
	color: #231e22 !important;
}
.site-header--scrolled .hallam-auth-login {
	color: #ffffff !important;
}
.mobile-auth-buttons {
	display: none;
}
@media (max-width: 1200px) {
	.top-bar__auth-buttons {
		gap: 10px;
		margin-right: 8px;
	}
	.hallam-auth-login {
		font-size: 0.9375rem;
	}
	.btn-hallam-signup {
		padding: 7px 14px;
		font-size: 0.8125rem;
	}
}
@media (max-width: 1024px) {
	.top-bar__auth-buttons {
		display: none;
	}
	.mobile-auth-buttons {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin-top: 14px;
		padding-top: 16px;
		border-top: 1px solid rgba(255, 255, 255, 0.1);
	}
	.mobile-auth-buttons .hallam-auth-login,
	.mobile-auth-buttons .btn-hallam-signup {
		width: 100%;
		text-align: center;
		padding: 14px 20px;
		font-size: 1rem;
	}
	.mobile-auth-buttons .hallam-auth-login {
		border: 1.5px solid rgba(255, 255, 255, 0.6);
		border-radius: 9999px;
	}
}
</style>
"""

TALK_ANCHOR = (
    '\t<a href="https://hallam.agency/contact/" class="button top-bar__button-one ">\n'
    '\t\tLet\u2019s talk\t</a>\n'
)

# Le groupe de boutons du theme (loupe + "Let's talk") : les parcours d'auth
# sont inseres juste avant, dans l'espace libre entre le menu et ce groupe.
DESKTOP_SLOT = '<div class="top-bar__buttons">'

MOBILE_AUTH = """
<div class="mobile-auth-buttons">
	<a href="/login" class="hallam-auth-login">Log in</a>
	<a href="/register" class="btn-hallam-signup">Sign up</a>
</div>
"""

DESKTOP_AUTH = """
<div class="top-bar__auth-buttons">
	<a href="/login" class="hallam-auth-login">Log in</a>
	<a href="/register" class="btn-hallam-signup">Sign up</a>
</div>
"""

# Les anciens liens de la plateforme utilisent la forme /#/route (routeur hash).
# La racine sert desormais la vitrine : on renvoie vers l'application.
LEGACY_HASH_SCRIPT = """
<script id="hallam-legacy-hash">
(function () {
	var hash = window.location.hash;
	if (hash && hash.charAt(1) === '/') {
		window.location.replace('/app.html' + hash);
	}
})();
</script>
"""

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read()


def download_fonts() -> list[str]:
    out = os.path.join(ASSETS, "fonts")
    os.makedirs(out, exist_ok=True)
    done = []
    for name in FONTS:
        dest = os.path.join(out, name)
        try:
            data = fetch(THEME + "fonts/" + name)
        except Exception as exc:  # pragma: no cover - reseau
            print(f"  ! police non telechargee {name}: {exc}")
            continue
        with io.open(dest, "wb") as fh:
            fh.write(data)
        done.append(name)
        print(f"  + police {name} ({len(data)} o)")
    return done


def localize(html: str) -> str:
    # 1. CSS / JS du theme vers la copie locale
    for src, dst in CSS_MAP.items():
        html = html.replace(THEME + src, "/showcase-assets/" + dst)
    # 2. Polices vers la copie locale
    for name in FONTS:
        html = html.replace(THEME + "fonts/" + name, "/showcase-assets/fonts/" + name)
    # 3. Script anti-bot Cloudflare (artefact de l'hebergeur, invisible a l'ecran)
    html = re.sub(
        r"<script>\(function\(\)\{function c\(\)\{var b=a\.contentDocument.*?</script>",
        "",
        html,
        flags=re.S,
    )
    return html


def inject_auth_buttons(html: str) -> str:
    """Ajoute les parcours Log in / Sign up en conservant le bouton de reference."""
    if html.count(TALK_ANCHOR) != 2:
        raise SystemExit(
            "ancre 'Let's talk' introuvable (attendu 2 occurrences, "
            f"trouve {html.count(TALK_ANCHOR)})"
        )
    if html.count(DESKTOP_SLOT) != 1:
        raise SystemExit(
            "groupe de boutons du theme introuvable (attendu 1, "
            f"trouve {html.count(DESKTOP_SLOT)})"
        )
    # 1ere occurrence du CTA : pied du menu mobile (off-canvas)
    html = html.replace(TALK_ANCHOR, TALK_ANCHOR + MOBILE_AUTH, 1)
    # barre desktop : les parcours d'auth precedent le groupe loupe + "Let's talk"
    html = html.replace(DESKTOP_SLOT, DESKTOP_AUTH + DESKTOP_SLOT, 1)
    # feuille de style des boutons
    html = html.replace("</head>", AUTH_CSS + "</head>", 1)
    # reprise des anciens liens de plateforme (/#/route)
    html = html.replace("</body>", LEGACY_HASH_SCRIPT + "</body>", 1)
    return html


def main() -> int:
    print("== telechargement de la reference live ==")
    live = fetch(REFERENCE_URL).decode("utf-8", "replace")
    print(f"  reference live : {len(live)} caracteres")

    cached = os.path.join(ROOT, "fresh_hallam_index.html")
    if os.path.exists(cached):
        with io.open(cached, encoding="utf-8", errors="replace") as fh:
            old = fh.read()
        if old.strip() != live.strip():
            print("  ! la copie locale differe de la reference live -> copie live utilisee")
        else:
            print("  copie locale identique a la reference live")

    print("== telechargement des polices ==")
    download_fonts()

    print("== generation de la page ==")
    html = localize(live)
    html = inject_auth_buttons(html)

    # garde-fou : plus aucune reference au CSS du theme
    assert THEME + "css/app.css" not in html, "le lien principal du CSS n'a pas ete localise"
    assert "challenge-platform" not in html, "le script Cloudflare est encore present"

    targets = [
        (os.path.join(PUBLIC, "landing.html"), html),
        (os.path.join(PUBLIC, "index.html"), html),
        # copie autonome du dossier showcase/ : chemins relatifs a showcase/assets
        (os.path.join(ROOT, "showcase", "index.html"), html.replace("/showcase-assets/", "assets/")),
    ]
    for dest, content in targets:
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with io.open(dest, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(content)
        digest = hashlib.sha256(content.encode("utf-8")).hexdigest()[:16]
        print(f"  + {os.path.relpath(dest, ROOT)} ({len(content)} o, sha {digest})")

    print("== controles ==")
    for pattern, label in (
        (r'<link rel=[\'"]stylesheet[\'"] id=[\'"]main-stylesheet-css[\'"][^>]*app\.css', "CSS principal"),
        (r'src=[\'"]/showcase-assets/js/app\.js', "JS du theme"),
        (r'/showcase-assets/fonts/Inter-Bold\.woff2', "police Inter Bold"),
        (r'top-bar__company-logo', "logo Hallam (SVG inline)"),
        (r'top-bar__auth-buttons', "boutons Log in / Sign up (desktop)"),
        (r'mobile-auth-buttons', "boutons Log in / Sign up (mobile)"),
        (r'Let\u2019s talk', "bouton de reference 'Let's talk' conserve"),
    ):
        ok = re.search(pattern, html) is not None
        print(f"  [{'OK ' if ok else 'KO '}] {label}")
        if not ok:
            return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
