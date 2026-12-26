import {parseCommand, requiresConfirmation, applyNoteCommand, readNotes, writeNotes} from "./commands.js";
const $ = id => document.getElementById(id);
const commandBox = $("command");
let notes = readNotes(localStorage);
let pending = null, timerEnds = null, timerInterval = null;
const say = message => { $("result").textContent = message; };
function renderNotes() {
  $("note-count").textContent = notes.length;
  $("notes").replaceChildren();
  if (!notes.length) {
    const li = document.createElement("li"); li.textContent="No notes yet."; $("notes").append(li);
  }
  for (const note of notes.slice().reverse()) {
    const li=document.createElement("li");
    li.textContent=note.body;
    const metadata=document.createElement("small");
    metadata.textContent = new Date(note.createdAt).toLocaleString();
    li.append(metadata); $("notes").append(li);
  }
}
function closeConfirmation() {
  pending=null; $("confirmation").hidden=true;
}
function requestConfirmation(command) {
  pending=command; $("confirmation").hidden=false;
  $("confirm-text").textContent = command.kind==="add-note"
    ? "Save this note in this browser?\n"+command.body
    : "Permanently clear all VoiceDesk notes from this browser?";
  $("confirm-ok").focus();
  say("Waiting for your explicit confirmation.");
}
$("confirm-ok").addEventListener("click", () => {
  if (!pending) return;
  const command=pending;
  const updated=applyNoteCommand(command, notes, true);
  closeConfirmation();
  if(!updated.ok) return say(updated.reason);
  try { writeNotes(localStorage, updated.notes); }
  catch { return say("The browser could not save this change. Your notes remain unchanged."); }
  notes=updated.notes;
  renderNotes();
  say(command.kind==="add-note" ? "Note saved locally." : "All local notes cleared.");
  commandBox.focus();
});
$("confirm-no").addEventListener("click", () => { closeConfirmation(); say("Cancelled. Nothing changed."); commandBox.focus(); });
function cancelTimer(message="Timer cancelled.") {
  clearInterval(timerInterval); timerInterval=null; timerEnds=null;
  $("timer-display").textContent="— : —";
  $("timer-message").textContent=message;
  $("timer-cancel").disabled=true;
}
function renderTimer() {
  if(timerEnds===null) return;
  const seconds=Math.max(0,Math.ceil((timerEnds-Date.now())/1000));
  if(!seconds) { cancelTimer("Time is up!"); say("⏰ Your focus timer has ended."); return; }
  $("timer-display").textContent=`${String(Math.floor(seconds/60)).padStart(2,"0")} : ${String(seconds%60).padStart(2,"0")}`;
}
function run(input) {
  if(pending) { say("Confirm or cancel the pending change before running another command."); return; }
  const cmd=parseCommand(input);
  if(requiresConfirmation(cmd)) return requestConfirmation(cmd);
  const locale=$("language").value;
  switch(cmd.kind) {
    case "help": $("help").open=true; say("Supported commands are shown below. Try one!"); break;
    case "time": say(new Date().toLocaleTimeString(locale,{hour:"numeric",minute:"2-digit"})); break;
    case "date": say(new Date().toLocaleDateString(locale,{dateStyle:"full"})); break;
    case "notes": say(`You have ${notes.length} local note(s).`); break;
    case "timer":
      if(timerEnds!==null) return say("A timer is already running. Cancel it before starting another.");
      timerEnds=Date.now()+cmd.minutes*60*1000;
      $("timer-message").textContent=`Focusing for ${cmd.minutes} minute(s).`;
      $("timer-cancel").disabled=false; renderTimer(); timerInterval=setInterval(renderTimer,250);
      say("Focus timer started."); break;
    case "cancel-timer": 
      if(timerEnds!==null){cancelTimer();say("Timer cancelled.");}else say("No timer is running.");break;
    case "calculate": say(String(cmd.result)); break;
    default: say(cmd.reason);
  }
}
$("command-form").addEventListener("submit",e=>{e.preventDefault();run(commandBox.value);});
$("timer-cancel").addEventListener("click",()=>run("cancel timer"));
for(const button of document.querySelectorAll("[data-command]")) {
  button.addEventListener("click",()=>{commandBox.value=button.dataset.command;run(commandBox.value);});
}
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
let recognition=null;
function speechButtons(active) {
  $("listen").disabled=active||!Recognition||!$("speech-consent").checked;
  $("stop").disabled=!active;
  $("language").disabled=active;
}
$("speech-consent").addEventListener("change",()=>{
  if(!$("speech-consent").checked && recognition) recognition.abort();
  speechButtons(!!recognition);
});
$("listen").addEventListener("click",()=>{
  if(!Recognition||!$("speech-consent").checked||recognition) return;
  try {
    recognition=new Recognition();
    recognition.lang=$("language").value;
    recognition.continuous=false; recognition.interimResults=false;
    recognition.onstart=()=>{speechButtons(true);$("speech-status").textContent="Listening once. Speak now.";};
    recognition.onresult=e=>{
      if(!$("speech-consent").checked) return;
      commandBox.value=e.results[0][0].transcript;
      $("speech-status").textContent="Transcribed. Review the text before selecting Run.";
      commandBox.focus();
    };
    recognition.onerror=e=>{$("speech-status").textContent=`Speech unavailable (${e.error}). Use typed commands.`;};
    recognition.onend=()=>{recognition=null;speechButtons(false); if($("speech-status").textContent==="Listening once. Speak now.") $("speech-status").textContent="Listening stopped.";};
    recognition.start(); speechButtons(true);
  } catch { recognition=null; speechButtons(false); $("speech-status").textContent="Could not start microphone. Use typed commands."; }
});
$("stop").addEventListener("click",()=>{recognition?.abort();$("speech-status").textContent="Listening stopped.";});
window.addEventListener("pagehide",()=>recognition?.abort());
if(!Recognition) $("speech-status").textContent="Speech recognition is unavailable in this browser. All typed commands still work.";
speechButtons(false);renderNotes();
