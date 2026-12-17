// Минги-Тау · Скачивание SDK пуш-уведомлений RuStore в проект (Веха 72).
//
// Зачем: хранилища RuStore не пускают зарубежные серверы сборки Expo
// (сборки 18.12 падали на «Could not resolve ru.rustore.sdk:pushclient»),
// а из России открываются. Эта программа запускается НА КОМПЬЮТЕРЕ
// владельца, скачивает SDK со всеми его библиотеками RuStore и кладёт в
// vendor/maven. Сборщик берёт их оттуда и в RuStore не ходит
// (подключение — plugins/withRustorePush.js).
//
// Запуск (папка проекта C:\dev\Diaspora):
//   node scripts/fetch-rustore-sdk.js
// Повторный запуск безопасен: папка vendor/maven каждый раз очищается и
// собирается заново (в ней только то, что скачала эта программа).
// При обновлении SDK — поменять START ниже и запустить заново.
//
// Скачиваются только библиотеки российских групп (ru.*, com.vk.*, one.*).
// Общие (androidx, kotlin, okhttp…) сборщик и так берёт у Google.

const fs = require("fs");
const path = require("path");

const START = [["ru.rustore.sdk", "pushclient", "6.9.1"]];

const REPOS = (process.env.RUSTORE_REPOS || "").split(",").filter(Boolean)
  .length
  ? process.env.RUSTORE_REPOS.split(",")
  : [
      "https://nexus-external.rustore.ru/repository/maven-rustore-exposed/",
      "https://nexus-external.vkteam.ru/repository/maven/",
    ];

const OUT = path.join(__dirname, "..", "vendor", "maven");

const OURS = /^(ru\.|com\.vk|one\.)/; // что качаем; остальное — у Google

function tag(xml, name) {
  const m = xml.match(new RegExp("<" + name + ">\\s*([^<]*?)\\s*</" + name + ">"));
  return m ? m[1] : null;
}

function section(xml, name) {
  const m = xml.match(new RegExp("<" + name + ">([\\s\\S]*?)</" + name + ">"));
  return m ? m[1] : "";
}

function props(xml, version, parentVersion) {
  const p = { "project.version": version, version: version };
  if (parentVersion) p["project.parent.version"] = parentVersion;
  const body = section(xml, "properties");
  const re = /<([A-Za-z0-9_.\-]+)>\s*([^<]*?)\s*<\/\1>/g;
  let m;
  while ((m = re.exec(body))) p[m[1]] = m[2];
  return p;
}

function fill(value, p) {
  if (!value) return value;
  return value.replace(/\$\{([^}]+)\}/g, (all, k) => (k in p ? p[k] : all));
}

function deps(xml, p) {
  const out = [];
  const re = /<dependency>([\s\S]*?)<\/dependency>/g;

  // Импортируемые описания-«платформы» из dependencyManagement
  // (scope import): без них сборщик не прочтёт описание библиотеки.
  const managed = section(xml, "dependencyManagement");
  let m;
  while ((m = re.exec(managed))) {
    const d = m[1];
    if ((tag(d, "scope") || "") !== "import") continue;
    out.push([fill(tag(d, "groupId"), p), fill(tag(d, "artifactId"), p), fill(tag(d, "version"), p)]);
  }

  // Обычные зависимости — без раздела dependencyManagement.
  const clean = xml.replace(/<dependencyManagement>[\s\S]*?<\/dependencyManagement>/g, "");
  const list = section(clean, "dependencies");
  re.lastIndex = 0;
  while ((m = re.exec(list))) {
    const d = m[1];
    const scope = tag(d, "scope") || "compile";
    if (scope === "test" || scope === "provided" || scope === "system") continue;
    if ((tag(d, "optional") || "") === "true") continue;
    out.push([fill(tag(d, "groupId"), p), fill(tag(d, "artifactId"), p), fill(tag(d, "version"), p)]);
  }
  return out;
}

// Зависимости из файла .module (описание Gradle; сборщик читает его
// вместо .pom, если он есть). Раздел dependencyConstraints НЕ берём:
// это лишь справка о версиях (у «платформы» tracer-platform — перечень
// ВСЕХ библиотек ОК), скачивать по нему ничего не нужно.
function moduleDeps(buf) {
  const out = [];
  let json;
  try {
    json = JSON.parse(buf.toString("utf8"));
  } catch {
    return out;
  }
  for (const v of json.variants || []) {
    for (const d of v.dependencies || []) {
      const ver = d.version || {};
      const version = ver.strictly || ver.requires || ver.prefers;
      if (d.group && d.module && version) out.push([d.group, d.module, version]);
    }
    const at = v["available-at"];
    if (at && at.group && at.module && at.version) out.push([at.group, at.module, at.version]);
  }
  return out;
}

async function get(url) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("код " + res.status);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (attempt === 3) throw new Error(url + " — " + e.message);
    }
  }
}

function dirOf(g, a, v) {
  return path.join(OUT, ...g.split("."), a, v);
}

async function fetchOne(g, a, v) {
  const rel = g.split(".").join("/") + "/" + a + "/" + v + "/";
  const base = a + "-" + v;
  for (const repo of REPOS) {
    const pom = await get(repo + rel + base + ".pom");
    if (!pom) continue;
    const dir = dirOf(g, a, v);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, base + ".pom"), pom);
    const xml = pom.toString("utf8");
    const head = xml
      .replace(/<parent>[\s\S]*?<\/parent>/g, "")
      .replace(/<dependencyManagement>[\s\S]*?<\/dependencyManagement>/g, "")
      .replace(/<dependencies>[\s\S]*?<\/dependencies>/g, "");
    const packaging = tag(head, "packaging") || "jar";
    if (packaging !== "pom") {
      const ext = packaging === "aar" ? "aar" : "jar";
      const file = await get(repo + rel + base + "." + ext);
      if (!file) throw new Error("нет файла " + base + "." + ext + " в " + repo);
      fs.writeFileSync(path.join(dir, base + "." + ext), file);
    }
    const module = await get(repo + rel + base + ".module");
    if (module) fs.writeFileSync(path.join(dir, base + ".module"), module);
    return { xml, repo, packaging, module };
  }
  return null;
}

async function main() {
  console.log("Скачиваю SDK RuStore в " + OUT);
  fs.rmSync(OUT, { recursive: true, force: true }); // чистый лист
  const queue = START.map((c) => c.slice());
  const done = new Set();
  const missing = [];
  let count = 0;

  while (queue.length) {
    const [g, a, v] = queue.shift();
    const key = g + ":" + a + ":" + v;
    if (done.has(key)) continue;
    done.add(key);
    if (!g || !a || !v || v.includes("${")) {
      missing.push(key + " (не разобрал версию)");
      continue;
    }
    if (!OURS.test(g)) continue; // общая библиотека — у Google

    const got = await fetchOne(g, a, v);
    if (!got) {
      missing.push(key);
      console.log("  ✗ не найдено: " + key);
      continue;
    }
    count++;
    console.log("  ✓ " + key + " (" + got.packaging + ")");

    const parentXml = section(got.xml, "parent");
    let parentVersion = null;
    if (parentXml) {
      parentVersion = tag(parentXml, "version");
      queue.push([tag(parentXml, "groupId"), tag(parentXml, "artifactId"), parentVersion]);
    }
    for (const d of deps(got.xml, props(got.xml, v, parentVersion))) queue.push(d);
    if (got.module) for (const d of moduleDeps(got.module)) queue.push(d);
  }

  console.log("");
  if (missing.length) {
    console.log("ОШИБКА: не удалось скачать:");
    for (const m of missing) console.log("  " + m);
    process.exit(1);
  }
  console.log("ГОТОВО: скачано библиотек — " + count + ". Папка vendor/maven готова.");
}

main().catch((e) => {
  console.log("ОШИБКА: " + e.message);
  process.exit(1);
});
