import React, {useState} from "react";

export const pct = n => (100 * n).toFixed(1) + "%";
export const score = n => n.toFixed(3);

export function ResearchMap({stats, onSearch, preview = false}) {
  const {points, variance} = stats.atlas;
  const [selected, select] = useState(points.find(p => p.label === "vision") || points[0]);
  if (!selected) return <p>Too few interest profiles to draw the map.</p>;
  const range = key => {
    const values = points.map(p => p[key]);
    return Math.max(...values) - Math.min(...values) || 1;
  };
  const x0 = Math.min(...points.map(p => p.x)), y0 = Math.min(...points.map(p => p.y));
  const x = p => 32 + (p.x - x0) * 536 / range("x");
  const y = p => 322 - (p.y - y0) * 288 / range("y");
  const related = selected.near.map(n => ({...points[n.id-1], sim:n.cosine}));
  function handlePointKey(e,p) {
    const keys = {ArrowRight:1, ArrowDown:1, ArrowLeft:-1, ArrowUp:-1};
    if (["Enter"," "].includes(e.key)) {
      e.preventDefault();
      select(p);
    } else if (keys[e.key]) {
      e.preventDefault();
      const i = (points.indexOf(p) + keys[e.key] + points.length) % points.length;
      select(points[i]);
      e.currentTarget.ownerSVGElement.querySelectorAll(".point")[i].focus();
    }
  }
  const graph = <div className="graph">
    <svg viewBox="0 0 600 356" aria-label="Principal component projection of faculty interests. Use arrow keys to move between profiles." role="group">
      {related.map(p => <line key={p.id} x1={x(p)} y1={y(p)} x2={x(selected)} y2={y(selected)} stroke="#3979dc" strokeWidth="2"/>)}
      {points.map(p => {
        const active = selected.id === p.id, near = related.some(n => n.id === p.id);
        return <g key={p.id} className="point" role="button" tabIndex={active ? 0 : -1} aria-label={p.label}
          aria-pressed={active} onClick={()=>select(p)}
          onKeyDown={e=>handlePointKey(e,p)}
          transform={"translate("+x(p)+" "+y(p)+")"}>
          <title>{p.label} · {p.names.join(", ")}</title>
          <circle r="14" fill="transparent"/>
          {active && <circle r="18" fill="#ffd68a66" stroke="#db7913" strokeWidth="2"/>}
          <circle r={active ? 11 : near ? 8 : 6 + Math.min(5,p.names.length-1)} fill={active ? "#e78116" : near ? "#1450bb" : "#6699d9"} stroke="white" strokeWidth="2"/>
        </g>;
      })}
    </svg>
  </div>;
  if (preview) return <div className="preview">
    {graph}
    <div className="between selection"><span className="dotLabel" title={selected.label}>{selected.label}</span>
      <button onClick={()=>onSearch(selected.label)}>Search topic ↗</button></div>
  </div>;
  return <>
    <div className="pageTitle"><div className="eyebrow">Faculty explorer</div><h1>Research map</h1>
      <p>Choose a point or interest to find faculty members working on related topics.</p></div>
    <div className="atlas">
      <div className="mapPanel">
        <div className="between"><b>{points.length} interest profiles</b><span>{stats.faculty} faculty members</span></div>
        {graph}
        <div className="legend"><span>Selected</span><span>Related interests</span><span>Other profiles</span></div>
      </div>
      <div className="card mapDetail">
        <label htmlFor="interest">Research interests</label>
        <select id="interest" value={selected.id} onChange={e=>select(points[Number(e.target.value)-1])}>
          {[...points].sort((a,b)=>a.label.localeCompare(b.label)).map(p=><option value={p.id} key={p.id}>{p.label}</option>)}
        </select>
        <h3>{selected.label}</h3>
        <p>{selected.names.join(" · ")}</p>
        <button className="primary" onClick={()=>onSearch(selected.label)}>Search this topic →</button>
        <h4>Closest profiles by cosine similarity</h4>
        {related.map(p=><button className="neighbor" key={p.id} onClick={()=>select(p)}><span>{p.label}</span><b>{score(p.sim)}</b></button>)}
      </div>
    </div>
    <p className="note">Each point represents a distinct set of listed interests. Larger dots represent more faculty. The two principal components show {pct(variance)} of variance. The lines use cosine similarity in all 384 dimensions, so the closest dot on screen can differ from the closest profile.</p>
    <div className="card topics">
      <div className="between"><h2>Faculty by topic</h2><a href="/heatmap.png" target="_blank" rel="noreferrer">View heatmap ↗</a></div>
      <p>Counts include listed interests and publication evidence. A faculty member can appear in several topics.</p>
      <div className="topicGrid">{[...stats.topics].sort((a,b)=>b.count-a.count).map(t=>
        <div key={t.topic}><span>{t.topic}</span><div className="track"><i style={{width:pct(t.count/stats.faculty)}}/></div><b>{t.count}</b></div>)}</div>
    </div>
  </>;
}

export function Evaluation({stats,result}) {
  const [metric,change] = useState("hit_at_5");
  const [example,select] = useState(0);
  const miss = stats.misses[example];
  const data = stats.benchmark;
  const winner = data.reduce((a,b)=>a[metric]>b[metric]?a:b);
  const fmt = metric === "mrr" ? score : pct;
  return <>
    <div className="pageTitle"><div className="eyebrow">Retrieval evaluation</div><h1>How well does search work?</h1>
      <p>Can the first passage of a project description retrieve its original title?</p></div>
    <section className="card benchmark">
      <div className="between"><h2>{data[0].queries} prompts · {data[0].titles} titles</h2>
        <select value={metric} onChange={e=>change(e.target.value)} aria-label="Metric">
          <option value="hit_at_5">Hit at 5</option><option value="hit_at_1">Hit at 1</option><option value="mrr">Mean reciprocal rank</option>
        </select>
      </div>
      <div className="benchChart">{data.map(m=><div key={m.method} className={m===winner?"winner":""}>
        <b>{m.method}</b><div className="track"><i style={{width:pct(m[metric])}}/></div><strong>{fmt(m[metric])}</strong></div>)}</div>
      <p>{metric==="mrr"?"Mean reciprocal rank rewards finding the source title near the top. A score of 1 means first place for every prompt.":metric==="hit_at_5"?"Hit at 5 measures how often the correct title appears in the first five results.":"Hit at 1 measures how often the correct title comes first."}</p>
      <details><summary>How we tested the models</summary><p>R ranks every distinct title without score cutoffs. It excludes prompts that repeat the full title and identical prompts shared across titles. Ties receive their average rank. This test uses historical descriptions and measures title retrieval. Supervisor availability and student satisfaction have yet to be evaluated.</p></details>
    </section>
    {miss && <section className="card errors">
      <div className="between"><h2>Where MiniLM missed the top five</h2>
        <button className="outline" onClick={()=>select((example+1)%stats.misses.length)}>Next example · {example+1}/{stats.misses.length} →</button>
      </div>
      <blockquote>{miss.prompt}</blockquote>
      <div className="pair">
        <div><small>MiniLM first choice</small><b>{miss.retrieved}</b></div>
        <div><small>Source title · Rank {miss.position}</small><b>{miss.expected}</b></div>
      </div>
    </section>}
    <div className="sectionHead"><h2>Compare a live query</h2></div>
    {result ? <Methods result={result}/> : <div className="card"><p>Run a search on the Find page to compare three rankings for the same idea here.</p></div>}
  </>;
}

export function Methods({result}) {
  return <div className="methods">
    <p className="query">Top past projects for “{result.query}”</p>
    <div className="cards">{Object.entries(result.methods).map(([key,rows])=>
      <section className="card" key={key}><h3>{key}</h3>
        <small>{{Keyword:"Words and phrases",MiniLM:"Meaning only",Hybrid:"Meaning, words and phrases"}[key]}</small>
        {rows.length===0 && <p>No positive scores.</p>}
        {rows.map((r,i)=><div className="methodRow" key={r.title}><b>{i+1}</b><span>{r.title}</span><small>{score(r.score)}</small></div>)}
      </section>)}</div>
    <p className="note">Compare positions across methods. Each ranks all project passages before display cutoffs. Keyword scores range up to 0.40. MiniLM and Hybrid scores range up to 1.</p>
  </div>;
}

export function Overlap({result,stats}) {
  const [selected,choose] = useState(result.terms.slice(0,3));
  const records = stats.catalog.filter((row,i)=>selected.length>0 && selected.every(t=>t.records.includes(i)));
  const unique = [...new Map(records.map(r=>[r.key,r])).values()];
  return <section className="card overlap">
    <h2>Which terms appear together?</h2>
    <p>Choose words from your idea to see earlier projects that mention all of them. Each number counts distinct titles whose title or description contains that term.</p>
    {result.query!==result.idea && <small>Normalized search text · {result.query}</small>}
    <div className="tags">{result.terms.map(t=><button key={t.term} aria-pressed={selected.includes(t)}
      onClick={()=>choose(selected.includes(t)?selected.filter(w=>w!==t):[...selected,t])}>{t.term} <b>{t.count}</b></button>)}</div>
    {selected.length>0 ? <>
      <div className="number">{unique.length} <small>of {stats.projects} titles match all selected terms</small></div>
      {unique.length>0 && <div className="recordList">{unique.map(r=><div key={r.key}><b>{r.title}</b><small>{r.faculty} · {r.session}</small></div>)}</div>}
    </> : <p>Choose at least one term. Try a more specific idea if no terms are available.</p>}
    <p className="note">This check uses exact words after normalization. Synonyms can be missed, and {stats.titleOnly} records have only a title to search. Zero matches cannot establish originality.</p>
  </section>;
}
