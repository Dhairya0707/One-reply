// Run from apps/api. All outbound calls are replaced with timed fixtures.
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { SqliteD1 } from "../tests/helpers/sqlite-d1.mjs";
import assert from "node:assert/strict";

const {default: app} = await import(pathToFileURL(resolve(process.argv[2] || "src","index.ts")));
const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
const db = new SqliteD1();
const env = { DB:db, ENVIRONMENT:"test", GROQ_API_KEY:"mock", NVIDIA_API_KEY:"mock", LIVE_WEB_SEARCH_ENABLED:"true", SERPER_API_KEY:"mock" };
let calls = 0;
globalThis.fetch = async url => {
  await delay(20);
  if (String(url).includes("syndication.twimg.com")) return Response.json({video:{variants:[]}});
  if (String(url).includes("serper.dev")) return Response.json({answerBox:{answer:"Fixture answer"}});
  calls++;
  return Response.json({choices:[{message:{content:"REPLY: Synthetic result."}}]});
};
try {
  for (const [kind,extra] of Object.entries({
    text:{}, image:{hasImage:true,imageUrl:"https://pbs.twimg.com/media/fixture.jpg"},
    video:{hasVideo:true}, web:{liveWeb:true}, combined:{hasVideo:true,liveWeb:true},
  })) {
    const times = [];
    calls = 0;
    for (let i=0;i<20;i++) {
      const now = Math.floor(Date.now()/1000);
      const token = encode({alg:"RS256"})+"."+encode({sub:"bench_"+kind,exp:now+600,nbf:now-1,iss:"https://clerk.onereply.app"})+".mock_signature";
      const postId = String(100000+kind.length*100+i);
      const start = performance.now();
      const response = await app.request("/api/generate", {
        method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
        body:JSON.stringify({post:"What changed in release "+postId+" today?",postId,...extra}),
      },env);
      assert.equal(response.status,200);
      assert.equal((await response.json()).text,"Synthetic result.");
      times.push(performance.now()-start);
    }
    times.sort((a,b)=>a-b);
    console.log(kind, {calls, median:((times[9]+times[10])/2).toFixed(1), p95:times[18].toFixed(1)});
  }
} finally {
  db.close();
}
