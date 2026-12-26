import {test} from "node:test";
import assert from "node:assert/strict";
import {parseCommand, requiresConfirmation, applyNoteCommand, readNotes, writeNotes, MAX_NOTES} from "../commands.js";
test("bilingual exact safe commands", ()=>{
  for(const text of ["time","समय","अभी कितने बजे हैं?"]) assert.equal(parseCommand(text).kind,"time");
  for(const text of ["date","आज की तारीख"]) assert.equal(parseCommand(text).kind,"date");
  assert.deepEqual(parseCommand("५ मिनट का टाइमर लगाओ"),{kind:"timer",minutes:5});
  assert.deepEqual(parseCommand("Set a timer for 20 minutes"),{kind:"timer",minutes:20});
  assert.equal(parseCommand("timer 121 minutes").kind,"invalid");
  assert.equal(parseCommand("timer 0 minutes").kind,"invalid");
});
test("calculator is bounded and avoids execution",()=>{
  assert.deepEqual(parseCommand("calculate 1.25 * 3"),{kind:"calculate",result:3.75});
  assert.equal(parseCommand("गणना १२ / ३").result,4);
  assert.equal(parseCommand("calculate 5/0").kind,"invalid");
  assert.equal(parseCommand("calculate 1+1; alert(1)").kind,"invalid");
  assert.equal(parseCommand("run rm -rf /").kind,"invalid");
  assert.equal(parseCommand("open private file").kind,"invalid");
});
test("notes require explicit confirmation and preserve text",()=>{
  const initial=[];
  const command=parseCommand("add note My <b>Text</b>");
  assert.equal(requiresConfirmation(command),true);
  assert.deepEqual(command,{kind:"add-note",body:"My <b>Text</b>"});
  assert.equal(applyNoteCommand(command,initial).ok,false);
  assert.deepEqual(initial,[]);
  const added=applyNoteCommand(command,initial,true,123);
  assert.deepEqual(added.notes,[{body:"My <b>Text</b>",createdAt:123}]);
  assert.equal(parseCommand("नोट लिखो नमस्ते").body,"नमस्ते");
  assert.equal(parseCommand("note "+"x".repeat(501)).kind,"invalid");
  const clear=parseCommand("सारे नोट्स हटाओ");
  assert.equal(applyNoteCommand(clear,added.notes,false).ok,false);
  assert.deepEqual(applyNoteCommand(clear,added.notes,true).notes,[]);
});
test("local storage reads, malformed data, limits",()=>{
  const store=new Map(), storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
  assert.deepEqual(readNotes(storage),[]);
  writeNotes(storage,[{body:"Sample",createdAt:1}]);
  assert.deepEqual(readNotes(storage),[{body:"Sample",createdAt:1}]);
  storage.setItem("voicedesk.notes.v1","bad json"); assert.deepEqual(readNotes(storage),[]);
  const filled=Array(MAX_NOTES).fill({body:"A",createdAt:1});
  assert.equal(applyNoteCommand({kind:"add-note",body:"B"},filled,true).ok,false);
});
