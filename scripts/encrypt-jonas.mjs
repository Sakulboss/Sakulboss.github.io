import { createCipheriv, createDecipheriv, pbkdf2Sync, randomBytes } from "node:crypto";
import { readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pagePath = path.join(root, "jonas", "index.html");
const sourcePath = path.join(root, "jonas", "source.html");
const encryptedPath = path.join(root, "jonas", "content.enc.json");
const unlockPath = path.join(root, "jonas", "unlock.html");
const marker = '<meta name="jonas-protected" content="true">';
const iterations = 600_000;

function readHidden(prompt) {
  const input = process.stdin;
  if (!input.isTTY || typeof input.setRawMode !== "function") {
    throw new Error("Bitte direkt in einem interaktiven Terminal ausführen.");
  }

  return new Promise((resolve, reject) => {
    process.stdout.write(prompt);
    readline.emitKeypressEvents(input);
    input.setRawMode(true);
    input.resume();
    let value = "";

    const cleanup = () => {
      input.off("keypress", onKeypress);
      input.setRawMode(false);
      process.stdout.write("\n");
    };
    const onKeypress = (character, key) => {
      if (key.ctrl && key.name === "c") {
        cleanup();
        reject(new Error("Abgebrochen."));
      } else if (key.name === "return" || key.name === "enter") {
        cleanup();
        resolve(value);
      } else if (key.name === "backspace") {
        value = value.slice(0, -1);
      } else if (!key.ctrl && character) {
        value += character;
      }
    };

    input.on("keypress", onKeypress);
  });
}

function deriveKey(password, salt) {
  return pbkdf2Sync(password, salt, iterations, 32, "sha256");
}

export function encryptHtml(html, password) {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", deriveKey(password, salt), iv);
  const ciphertext = Buffer.concat([cipher.update(html, "utf8"), cipher.final()]);
  return {
    version: 1,
    kdf: "PBKDF2-SHA-256",
    iterations,
    cipher: "AES-256-GCM",
    salt: salt.toString("base64"),
    iv: iv.toString("base64"),
    ciphertext: ciphertext.toString("base64"),
    tag: cipher.getAuthTag().toString("base64")
  };
}

export function decryptHtml(payload, password) {
  const decipher = createDecipheriv(
    "aes-256-gcm",
    deriveKey(password, Buffer.from(payload.salt, "base64")),
    Buffer.from(payload.iv, "base64")
  );
  decipher.setAuthTag(Buffer.from(payload.tag, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertext, "base64")),
    decipher.final()
  ]).toString("utf8");
}

async function main() {
  const decryptMode = process.argv.includes("--decrypt");
  const page = await readFile(pagePath, "utf8");

  if (decryptMode) {
    if (!page.includes(marker)) throw new Error("Die Jonas-Seite ist noch nicht verschlüsselt.");
    let source;
    try {
      await readFile(sourcePath);
      throw new Error("jonas/source.html existiert bereits; sie wird nicht überschrieben.");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    const password = await readHidden("Passwort: ");
    const payload = JSON.parse(await readFile(encryptedPath, "utf8"));
    const html = decryptHtml(payload, password);
    await writeFile(sourcePath, html, { flag: "wx" });
    console.log("Entschlüsselte Datei lokal erstellt: jonas/source.html");
    return;
  }

  const sourceExists = await readFile(sourcePath, "utf8").then(() => true, error => {
    if (error.code === "ENOENT") return false;
    throw error;
  });
  if (page.includes(marker) && !sourceExists) {
    throw new Error("Die Seite ist bereits geschützt. Erst mit --decrypt eine lokale Quelle erstellen.");
  }
  const html = sourceExists ? await readFile(sourcePath, "utf8") : page;
  if (html.includes(marker)) throw new Error("Die Eingabe ist bereits die Passwortseite, nicht der Originalinhalt.");

  const password = await readHidden("Neues Passwort (mindestens 12 Zeichen): ");
  if ([...password].length < 12) throw new Error("Das Passwort muss mindestens 12 Zeichen lang sein.");
  const confirmation = await readHidden("Passwort wiederholen: ");
  if (password !== confirmation) throw new Error("Die Passwörter stimmen nicht überein.");

  const payload = encryptHtml(html, password);
  if (decryptHtml(payload, password) !== html) throw new Error("Interne Prüfung der Verschlüsselung fehlgeschlagen.");

  const suffix = `${process.pid}.${randomBytes(6).toString("hex")}.tmp`;
  const encryptedTempPath = `${encryptedPath}.${suffix}`;
  const pageTempPath = `${pagePath}.${suffix}`;
  await writeFile(encryptedTempPath, `${JSON.stringify(payload)}\n`, { flag: "wx" });
  await writeFile(pageTempPath, await readFile(unlockPath), { flag: "wx" });
  await rename(encryptedTempPath, encryptedPath);
  await rename(pageTempPath, pagePath);
  if (sourceExists) await unlink(sourcePath);
  console.log("Jonas-Seite verschlüsselt. Veröffentliche die Änderungen an index.html und content.enc.json.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
