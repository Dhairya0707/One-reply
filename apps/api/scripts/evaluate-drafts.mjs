// Explicit live evaluation. Only synthetic fixtures and the selected provider key are used.
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { randomInt } from "node:crypto";

const [baseline,provider="groq"] = process.argv.slice(2);
const credential = {groq:process.env.GROQ_API_KEYS ? "GROQ_API_KEYS" : "GROQ_API_KEY", nvidia:"NVIDIA_API_KEY"}[provider];
if (!baseline || !credential || !process.env[credential]) throw Error("Provide baseline src path and configured provider");
const fixtures = [
  [1,"Which features do you actually use?", "I use saved searches"],
  [2,"We just shipped offline mode.", "this will help on flights"],
  [3,"How often did you release?", "2–3 features a week"],
  [4,"How do you skim commit history?", "git log --oneline"],
  [5,"What broke and how did you fix it?", "duplicate jobs, added idempotency keys"],
  [6,"How do you handle retries?", "backoff", {tactic:"question"}],
  [7,"Finally got my first paying customer!", ""],
  [9,"Why did you switch databases?", "simpler backups", {parentContext:"Redis is great",threadComments:[{handle:"other",text:"I lost data"}]}],
  [11,"आज क्या बनाया?", "एक छोटा कैलेंडर"],
  [13,"Any advice for a first launch?", "one line about talking to users", {replyMemory:"Give replies a little more detail."}],
  [14,"Is the beta free?", "", {threadComments:[{handle:"other",text:"It costs $30"}]}],
];
const versions = await Promise.all([baseline,"src"].map(async root => {
  const load = file => import(pathToFileURL(resolve(root,file)));
  return {...await load("engine.ts"), ...await load("services/ai.ts")};
}));
const key = {};
const selected = process.argv.slice(4).map(Number);
for (const [id,post,take,extras] of fixtures) {
  if (selected.length && !selected.includes(id)) continue;
  const first = randomInt(2);
  key[id] = first ? "A" : "B";
  for (const [label,index] of [["A",first],["B",1-first]]) {
    const {assembleReplyPrompt,executeGeneration} = versions[index];
    const input = assembleReplyPrompt({post,take,tone:"Casual",style:"Plain",length:"Short",tactic:"auto",...extras});
    const sourceContext = [post, extras?.quoteContext, extras?.parentContext].filter(Boolean).join("\n");
    const start = performance.now();
    try {
      const result = await executeGeneration(
        {[credential]:process.env[credential]},
        {...input,post,threadComments:extras?.threadComments,sourceContext,userTake:take}
      );
      console.log(JSON.stringify({id,label,text:result.text,qualityFlags:result.qualityFlags,ms:Math.round(performance.now()-start),model:result.model}));
    } catch (error) {
      console.log(JSON.stringify({id,label,error:error.name,status:error.cause?.status}));
      if (error.cause?.status === 429) {
        process.exitCode = 1;
        break;
      }
    }
  }
  if (process.exitCode) break;
}
console.log(JSON.stringify({candidate:key}));
