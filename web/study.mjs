export const methods = ["MiniLM", "Hybrid"];
export const storageKey = "fyp.blind-study.v1";

// A saved round contains only grades and the two orderings of the shuffled cards.
export function validRound(round) {
  const g = round?.grades;
  if (!Array.isArray(g) || g.length < 3 || g.length > 6 ||
      !g.every(value => [0,1,2].includes(value))) return false;
  for (const method of methods) {
    const ids = round.ranks?.[method];
    if (!Array.isArray(ids) || ids.length !== 3 || new Set(ids).size !== 3 ||
        ids.some(i => !Number.isInteger(i) || i < 0 || i >= g.length)) return false;
  }
  return new Set(methods.flatMap(method => round.ranks[method])).size === g.length;
}

const dcg = grades => grades.slice(0,3).reduce((sum, grade, i) =>
  sum + (2 ** grade - 1) / Math.log2(i + 2), 0);

export function evaluate(round) {
  if (!validRound(round)) throw Error("Please rate every profile.");
  const ideal = dcg([...round.grades].sort((a,b) => b-a));
  return methods.map(method => {
    const grades = round.ranks[method].map(i => round.grades[i]);
    return {method, grades, strong:grades.filter(g => g === 2).length,
      ndcg:ideal > 0 ? dcg(grades) / ideal : null};
  });
}

export function summarize(rounds) {
  const scores = rounds.map(evaluate);
  return methods.map((method,index) => {
    const rows = scores.map(s => s[index]);
    const ranked = rows.filter(r => r.ndcg !== null);
    return {method, eligible:ranked.length,
      strong:rows.reduce((s,r)=>s+r.strong,0),
      ndcg:ranked.length ? ranked.reduce((s,r)=>s+r.ndcg,0)/ranked.length : null};
  });
}

export function asCsv(rounds) {
  const lines = ["round,method,profile_1,profile_2,profile_3,grade_1,grade_2,grade_3,strong_matches,ndcg_at_3"];
  rounds.forEach((r,index) => {
    for (const m of evaluate(r)) {
      lines.push([index+1,m.method,...r.ranks[m.method].map(i=>i+1),...m.grades,
        m.strong,m.ndcg?.toFixed(6) ?? ""].join(","));
    }
  });
  return lines.join("\r\n")+"\r\n";
}
