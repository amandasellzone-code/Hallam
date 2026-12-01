"""Configure le transporteur Brevo : .env local (gitignore) + .env.example (placeholder).

La cle API n'est JAMAIS codee en dur (protection push GitHub) : elle est lue
dans la variable d'environnement BREVO_API_KEY, ou reprise de backend/.env
si elle y figure deja.
"""
import io
import os

BACKEND = r"C:\Users\Tresor\Documents\hallam\backend"
ENV_FILE = os.path.join(BACKEND, ".env")
EXAMPLE_FILE = os.path.join(BACKEND, ".env.example")

SENDER = "Hallam Station <no-reply@hallam.services>"


def resolve_key() -> str:
    """Cle Brevo depuis l'environnement, sinon depuis backend/.env deja configure."""
    key = (os.environ.get("BREVO_API_KEY") or "").strip()
    if key:
        return key
    if os.path.exists(ENV_FILE):
        with io.open(ENV_FILE, encoding="utf-8") as fh:
            for line in fh.read().split("\n"):
                if line.startswith("BREVO_API_KEY="):
                    return line.split("=", 1)[1].strip()
    raise SystemExit(
        "BREVO_API_KEY introuvable : definir la variable d'environnement "
        "puis relancer ce script."
    )


def read(path: str) -> str:
    with io.open(path, encoding="utf-8") as fh:
        return fh.read()


def write(path: str, text: str) -> None:
    with io.open(path, "w", encoding="utf-8", newline="") as fh:
        fh.write(text)


def set_var(text: str, key: str, value: str) -> str:
    """Remplace la valeur d'une variable si elle existe, sinon l'ajoute en fin de fichier."""
    lines = text.split("\n")
    replaced = False
    for idx, line in enumerate(lines):
        if line.startswith(key + "="):
            lines[idx] = "%s=%s" % (key, value)
            replaced = True
            break
    if not replaced:
        while lines and lines[-1].strip() == "":
            lines.pop()
        lines.append("%s=%s" % (key, value))
        lines.append("")
    return "\n".join(lines)


def main() -> int:
    key = resolve_key()
    env = read(ENV_FILE)
    env = set_var(env, "BREVO_API_KEY", key)
    env = set_var(env, "EMAIL_FROM", SENDER)
    write(ENV_FILE, env)
    print("OK backend/.env : BREVO_API_KEY + EMAIL_FROM ecrits (fichier ignore par git)")

    example = read(EXAMPLE_FILE)
    example = set_var(example, "BREVO_API_KEY", "REPLACE_WITH_BREVO_API_KEY")
    example = set_var(example, "EMAIL_FROM", SENDER)
    example = example.replace("https://www.marketflowing.com", "https://www.hallam.services")
    example = example.replace("https://api.marketflowing.com", "https://hallam-platform-api.onrender.com")
    example = example.replace("admin@marketflowing.com", "admin@hallam.services")
    example = example.replace(
        "# Resend email\nRESEND_API_KEY=REPLACE_WITH_RESEND_API_KEY",
        "# Transactional email - Brevo (prioritaire) ou Resend (repli)\n"
        "BREVO_API_KEY=REPLACE_WITH_BREVO_API_KEY\n"
        "RESEND_API_KEY=REPLACE_WITH_RESEND_API_KEY",
    )
    write(EXAMPLE_FILE, example)
    print("OK backend/.env.example : placeholder Brevo + URLs hallam.services")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
