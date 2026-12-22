import test from "node:test";
import assert from "node:assert/strict";
import {asCsv, evaluate, summarize, validRound} from "./study.mjs";

const ranks = {MiniLM:[0,1,2], Hybrid:[2,1,3]};
const round = {grades:[2,1,0,0], ranks};
const zero = {grades:[0,0,0,0], ranks};

test("paired evaluation uses the best order of all pooled grades", () => {
  const [mini, hybrid] = evaluate(round);
  assert.equal(mini.ndcg, 1);
  assert.equal(mini.strong, 1);
  assert.equal(hybrid.strong, 0);
  const weight = 1 / Math.log2(3);
  assert.ok(Math.abs(hybrid.ndcg - weight / (3 + weight)) < 1e-10);
  assert.deepEqual(hybrid.grades,[0,1,0]);
});

test("all-zero rounds affect match counts but have no normalized ranking score", () => {
  assert.equal(evaluate(zero)[0].ndcg, null);
  const [mini] = summarize([round,zero]);
  assert.equal(mini.eligible,1);
  assert.equal(mini.ndcg,1);
  assert.equal(mini.strong,1);
  assert.equal(summarize([])[0].ndcg,null);
});

test("only complete paired rankings over the same pool are accepted", () => {
  assert.equal(validRound(round),true);
  assert.equal(validRound({grades:[2,null,1,2],ranks}),false);
  assert.equal(validRound({grades:[2,0,1,2,1],ranks}),false);
  assert.equal(validRound({grades:[2,0,1,2],ranks:{...ranks,Hybrid:[0,3,3]}}),false);
  assert.equal(validRound({grades:[2,0,1,2],ranks:{...ranks,Hybrid:[0,3,4]}}),false);
});

test("CSV exports two rows per round with only position numbers and ratings", () => {
  const lines = asCsv([{...round,idea:"private text"},zero]).trim().split("\r\n");
  assert.equal(lines.length,5);
  assert.equal(lines[1],"1,MiniLM,1,2,3,2,1,0,1,1.000000");
  assert.equal(lines[4],"2,Hybrid,3,2,4,0,0,0,0,");
  assert.equal(lines.join().includes("private text"),false);
});
