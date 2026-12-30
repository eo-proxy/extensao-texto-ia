import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { mockChrome } from "../tests/mock-chrome.mjs";
import { contentHarness } from "../tests/content-harness.mjs";
class Element {
  constructor(id = "") {
    Object.assign(this, { id, value: "", textContent: "", disabled: false, hidden: false, type: "password", checked: false, children: [], listeners: {} });
    const classes = new Set(["hidden"]);
    this.classList = { add: (c) => classes.add(c), remove: (c) => classes.delete(c), contains: (c) => classes.has(c), toggle: (c, on) => on ? classes.add(c) : classes.delete(c) };
  }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  fire(name) { return this.listeners[name]?.({ target: this }); }
  replaceChildren() { this.children = []; }
  append(item) { this.children.push(item); }
  setAttribute(name, value) { this[name] = value; }
}
const html = await readFile(new URL("../brave-text-assistant/sidepanel.html", import.meta.url), "utf8");
const elements = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map((match) => [match[1], new Element(match[1])]));
const env = mockChrome({ "sitePreference:https://example.com": { enabled: true, revision: "site-test" } });
globalThis.chrome = env.chrome;
await import("../brave-text-assistant/service-worker.js");
const sent = [];
env.chrome.runtime.sendMessage = (message) => {
  sent.push(message);
  return new Promise((resolve) => env.listeners.message(message, { id: env.chrome.runtime.id, url: env.chrome.runtime.getURL("sidepanel.html") }, resolve));
};
globalThis.document = { getElementById: (id) => elements[id], createElement: () => new Element(), querySelectorAll: () => [] };
globalThis.window = { scrollTo() {} };
await import("../brave-text-assistant/sidepanel.js");
const flush = () => new Promise(setImmediate);
await flush();

elements.apiKey.value="fixture-only"; elements.model.value="gpt-test";
await elements.saveSettings.fire("click");
env.permissions.add("https://api.openai.com/*");
env.chrome.scripting={executeScript:async()=>{}};
env.chrome.tabs.query=async()=>[{id:5,url:"https://example.com/page"}];
test("Limpar ou reler o campo invalida a revisão anterior", async t => {
const previous = globalThis.fetch;
t.after(() => {globalThis.fetch = previous;});
let field="Texto A";
env.chrome.tabs.sendMessage=async()=>({ok:true,text:field,selectedOnly:false});
for(const mode of ["limpar","reler"]){
 field="Texto A";
 await elements.readButton.fire("click");
 let finish;
 globalThis.fetch=()=>new Promise(resolve=>finish=resolve);
 const review=elements.rewriteButton.fire("click");
 for(let i=0;i<100&&!finish;i++)await new Promise(r=>setTimeout(r,3));
 assert.ok(finish,elements.status.textContent);
 if(mode==="limpar")await elements.clearButton.fire("click");
 else {field="Texto B";await elements.readButton.fire("click");}
 finish({ok:true,json:async()=>({status:"completed",output:[{type:"message",content:[{type:"output_text",text:"Sugestão de A"}]}]})});
 await review;
 assert.equal(elements.suggestionWrap.classList.contains("hidden"),true);
 assert.equal(elements.suggestion.value,"");
 assert.equal(elements.sourceText.textContent, mode==="limpar"?"":"Texto B");
}

});
