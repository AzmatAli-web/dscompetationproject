// Rebuild with the same ONNX runtime, weights and tokenizer used by the browser.
const fs = require("node:fs");
const vm = require("node:vm");
const crypto = require("node:crypto");
const makeEncoder = require("./web/embed.js");

function browserRuntime() {
  const wasm = fs.readFileSync("web/ort-wasm-simd.wasm");
  // Run the bundled browser build in a context with the required Web APIs.
  const browser = {
    console, WebAssembly, URL, TextEncoder, TextDecoder, performance,
    setTimeout, clearTimeout, Response, Blob, location: {href: "http://localhost/"},
    fetch: async () => new Response(wasm, {headers: {"Content-Type": "application/wasm"}})
  };
  for (const name of Object.getOwnPropertyNames(globalThis)) {
    if (/Array|Buffer|DataView/.test(name)) browser[name] = globalThis[name];
  }
  browser.self = browser;
  const source = fs.readFileSync("web/ort.wasm.min.js", "utf8");
  return vm.runInNewContext(source + "\nort;", browser);
}

async function build() {
  const parts = fs.readdirSync("model").filter(name => name.startsWith("mini.onnx.part")).sort();
  const model = Buffer.concat(parts.map(name => fs.readFileSync("model/" + name)));
  const encode = await makeEncoder(browserRuntime(), model,
    fs.readFileSync("web/vocab.txt", "utf8"), "http://localhost/");
  const files = ["data/Faculty55.csv", "data/Publications.csv", "data/PastProjects.csv",
    "web/vocab.txt", "web/embed.js", ...parts.map(name => "model/" + name)];
  for (const [src, dest] of [["passages", "vectors"], ["research", "research"]]) {
    const rows = JSON.parse(fs.readFileSync("data/" + src + ".json", "utf8"));
    const file = "data/" + dest + ".bin";
    const bytes = Buffer.alloc(rows.length * 384 * 4);
    for (const [i, row] of rows.entries()) {
      const v = await encode(row.text);
      if (v.length !== 384 || !v.every(Number.isFinite)) throw Error("Invalid vector at " + i);
      v.forEach((value, j) => bytes.writeFloatLE(value, 4 * (384 * i + j)));
    }
    fs.writeFileSync(file + ".tmp", bytes);
    fs.renameSync(file + ".tmp", file);
    files.push(file);
    console.log("Encoded", rows.length, src);
  }
  // Detect accidental changes to the data, model or index at startup.
  const checks = files.map(file =>
    crypto.createHash("md5").update(fs.readFileSync(file)).digest("hex") + "  " + file);
  fs.writeFileSync("data/index.md5", checks.join("\n") + "\n");
}

build().catch(error => { console.error(error); process.exitCode = 1; });
