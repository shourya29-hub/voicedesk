import {test} from "node:test";
import assert from "node:assert/strict";

// Exercise the entry module in a minimal DOM adapter so the event wiring can
// be tested without downloading a browser. The README documents manual UI tests.
class Element {
  constructor() { this.listeners={}; this.children=[]; this.dataset={}; this.value=""; this.textContent=""; this.disabled=false; this.hidden=true; this.checked=false; }
  addEventListener(type, fn) { this.listeners[type]=fn; }
  replaceChildren() { this.children=[]; }
  append(child) { this.children.push(child); }
  focus() {}
  emit(type) { this.listeners[type]?.({preventDefault(){}}); }
}
test("app entry: execute typed commands, explicitly confirm mutations, persist, and stop timer", async()=>{
  const fields = new Map();
  const get = id=>fields.get(id) ?? (fields.set(id,new Element()),fields.get(id));
  get("language").value="en-IN";
  get("confirmation").hidden=true;
  const map=new Map();
  globalThis.localStorage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
  globalThis.window={addEventListener(){}};
  globalThis.document={getElementById:get,createElement:()=>new Element(),querySelectorAll:()=>[]};
  const run=cmd=>{get("command").value=cmd; get("command-form").emit("submit");};
  await import("../app.js");
  assert.equal(get("listen").disabled,true);
  run("calculate 12 * 4"); assert.equal(get("result").textContent,"48");
  run("नोट लिखो नमस्ते"); assert.equal(get("confirmation").hidden,false);
  get("confirm-no").emit("click"); assert.equal(get("note-count").textContent,0);
  run("add note Project test"); get("confirm-ok").emit("click");
  assert.equal(get("notes").children[0].textContent,"Project test");
  assert.equal(JSON.parse(map.get("voicedesk.notes.v1"))[0].body,"Project test");
  run("५ मिनट का टाइमर लगाओ");
  try {assert.match(get("timer-display").textContent,/^05 : 00$/);}
  finally {get("timer-cancel").emit("click");}
  assert.equal(get("timer-message").textContent,"Timer cancelled.");
  run("clear notes"); get("confirm-ok").emit("click");
  assert.deepEqual(JSON.parse(map.get("voicedesk.notes.v1")),[]);
});
