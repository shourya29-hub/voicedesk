// A deliberately small, deterministic bilingual command parser. No eval or shell.
export const MAX_NOTE_LENGTH = 500;
export const MAX_NOTES = 50;
const digitMap = "०१२३४५६७८९";
export function parseCommand(input) {
  const raw = String(input ?? "").trim();
  const command = raw.toLocaleLowerCase().replace(/[?।.!]+$/u, "").trim();
  const numeric = command.replace(/[०-९]/gu, c => digitMap.indexOf(c));
  if (/^(help|commands|मदद|कमांड|सहायता)$/u.test(command)) return {kind:"help"};
  if (/^(time|what time is it|current time|समय|कितने बजे हैं|अभी कितने बजे हैं)$/u.test(command)) return {kind:"time"};
  if (/^(date|today's date|what is the date|तारीख|आज की तारीख|आज क्या तारीख है)$/u.test(command)) return {kind:"date"};
  if (/^(show (my )?notes|notes|नोट्स दिखाओ|मेरे नोट्स दिखाओ)$/u.test(command)) return {kind:"notes"};
  if (/^(clear notes|delete all notes|सारे नोट्स हटाओ|सभी नोट्स हटाओ)$/u.test(command)) return {kind:"clear-notes"};
  if (/^(cancel timer|stop timer|टाइमर बंद करो|टाइमर रद्द करो)$/u.test(command)) return {kind:"cancel-timer"};
  let match = raw.match(/^(?:add note|save note|note|नोट लिखो|नोट जोड़ो|नोट सहेजो)\s*[:：]?\s+(.+)$/isu);
  if (match) {
    const body = match[1].trim();
    return body.length <= MAX_NOTE_LENGTH ? {kind:"add-note", body} : {kind:"invalid", reason:"Keep notes under 500 characters."};
  }
  match = numeric.match(/^(?:(?:set (?:a )?)?timer(?: for)?\s+(\d{1,3})\s*(?:minutes?|mins?)|(?:\s*)?(\d{1,3})\s*मिनट(?: का)?\s+टाइमर(?: लगाओ)?|टाइमर\s+(\d{1,3})\s*मिनट)$/u);
  if (match) {
    const minutes = Number(match[1] || match[2] || match[3]);
    return minutes >= 1 && minutes <= 120 ? {kind:"timer", minutes} : {kind:"invalid", reason:"Choose 1–120 minutes."};
  }
  match = numeric.match(/^(?:calculate|गणना)\s+(-?\d{1,9}(?:\.\d{1,8})?)\s*(\+|-|\*|\/|×|÷)\s*(-?\d{1,9}(?:\.\d{1,8})?)$/u);
  if (match) {
    const a=Number(match[1]), b=Number(match[3]), op=match[2];
    if (["/","÷"].includes(op) && b===0) return {kind:"invalid", reason:"Cannot divide by zero."};
    const result = op==="+" ? a+b : op==="-" ? a-b : ["*","×"].includes(op) ? a*b : a/b;
    return {kind:"calculate", result:Number(result.toPrecision(14))};
  }
  return {kind:"invalid", reason:"That command isn't supported. Select Help to see the allowed commands."};
}
export function requiresConfirmation(command) {
  return command.kind === "add-note" || command.kind === "clear-notes";
}
export function applyNoteCommand(command, notes, confirmed = false, now = Date.now()) {
  if (!requiresConfirmation(command) || !confirmed) return {ok:false, notes, reason:"Confirmation required."};
  if (command.kind === "clear-notes") return {ok:true, notes:[]};
  if (typeof command.body !== "string" || !command.body.trim() || command.body.length > MAX_NOTE_LENGTH) return {ok:false, notes, reason:"Invalid note."};
  if (notes.length >= MAX_NOTES) return {ok:false, notes, reason:"Storage limit reached (50 notes). Clear notes first."};
  return {ok:true, notes:[...notes, {body:command.body.trim(), createdAt:now}]};
}
export function readNotes(storage) {
  try {
    const raw = JSON.parse(storage.getItem("voicedesk.notes.v1") || "[]");
    return Array.isArray(raw) ? raw.filter(note => note && typeof note.body === "string" && note.body.length <= MAX_NOTE_LENGTH && Number.isFinite(note.createdAt)).slice(0,MAX_NOTES) : [];
  } catch {
    return [];
  }
}
export function writeNotes(storage, notes) {
  storage.setItem("voicedesk.notes.v1", JSON.stringify(notes));
}
