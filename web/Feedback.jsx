import React, {useEffect, useState} from "react";
import {storageKey, validRound, evaluate, summarize, asCsv} from "./study.mjs";

const labels = ["No fit", "Partial fit", "Strong fit"];
const metric = value => value === null ? "N/A" : value.toFixed(3);

function readHistory() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (Array.isArray(data) && data.every(validRound)) return {rounds:data, error:""};
    return {rounds:[],error:"Saved feedback is unreadable. Export or clear the original browser data before saving more."};
  } catch {
    return {rounds:[],error:"Cannot read feedback storage. You can still run a practice round."};
  }
}

function exportData(rounds) {
  const url = URL.createObjectURL(new Blob([asCsv(rounds)], {type:"text/csv;charset=utf-8"}));
  const a = document.createElement("a");
  a.href = url;
  a.download = "supervisor-feedback.csv";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function History({rounds,clear}) {
  const [confirm,setConfirm] = useState(false);
  const totals = summarize(rounds);
  return <section className="card history">
    <div className="between">
      <h2>Saved feedback</h2>
      <span className="score">{rounds.length} {rounds.length===1?"round":"rounds"}</span>
    </div>
    {!rounds.length ? <p>No saved rounds in this browser. Try a blind test above.</p> : <>
      <p>Each round compares the same idea under both methods. Repeat submissions can come from one person.</p>
      <div className="pair">{totals.map(m=><div key={m.method}>
        <h3>{m.method}</h3>
        <strong>{m.strong} / {3*rounds.length}</strong> strong matches
        <div className="track"><i style={{width:(m.strong/(3*rounds.length)*100)+"%"}}/></div>
        <b>{metric(m.ndcg)}</b> mean nDCG@3
      </div>)}</div>
      <small>{totals[0].eligible} of {rounds.length} rounds had at least one positive rating and count toward mean nDCG@3. Strong-match counts include every saved round.</small>
      <div className="studyActions">
        <button className="outline" onClick={()=>exportData(rounds)}>Export CSV</button>
        {!confirm ? <button className="link" onClick={()=>setConfirm(true)}>Clear saved rounds</button> :
          <><button className="danger" onClick={()=>{clear();setConfirm(false);}}>Delete all {rounds.length} rounds</button>
            <button className="link" onClick={()=>setConfirm(false)}>Cancel</button></>}
      </div>
    </>}
    <details><summary>How to interpret the scores</summary>
      <p>A strong match is a profile rated “Strong fit”. A score called nDCG@3 measures whether the most relevant profiles appear first. A score of 1 means the ranking achieved the best possible order of grades among the profiles shown.</p>
      <p>The three grades earn 0, 1 or 3 points. Points are discounted by log₂(rank + 1) and divided by the best possible total for three profiles. Rounds with no positive ratings have no meaningful denominator.</p>
      <p>These are local judgments of topical fit. They cannot establish availability, supervision quality or acceptance rates.</p>
    </details>
  </section>;
}

export function Feedback({request,examples}) {
  const [idea,setIdea] = useState("");
  const [batch,setBatch] = useState(null);
  const [grades,setGrades] = useState([]);
  const [busy,setBusy] = useState(false);
  const [revealed,reveal] = useState(false);
  const [saved,setSaved] = useState(false);
  const [message,say] = useState("");
  const [history,setHistory] = useState(readHistory);
  useEffect(()=>{
    const sync = e => { if (!e.key || e.key===storageKey) setHistory(readHistory()); };
    window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[]);
  const rated = grades.filter(g=>g!==null).length;
  const round = batch && {grades,ranks:batch.ranks};
  function reset() {
    setBatch(null);setIdea("");setGrades([]);reveal(false);setSaved(false);say("");
    window.scrollTo(0,0);
  }
  async function begin(e) {
    e.preventDefault();
    if (busy || !/[a-z0-9]/i.test(idea)) return;
    setBusy(true);say("Preparing profiles locally…");
    try {
      const {data} = await request(idea.trim(),"/study");
      setBatch(data);setGrades(data.cards.map(()=>null));say("");
      window.scrollTo(0,0);
    } catch(e) { say(e.message); }
    finally { setBusy(false); }
  }
  function save() {
    if (saved || !revealed || !validRound(round)) return;
    const latest = readHistory();
    if (latest.error) {setHistory(latest);return;}
    const rounds = [...latest.rounds,round];
    try {
      localStorage.setItem(storageKey,JSON.stringify(rounds));
      setHistory({rounds,error:""});setSaved(true);say("Round saved in this browser.");
    } catch {say("This browser could not save the round. Check storage settings or space.");}
  }
  function clear() {
    try {
      localStorage.removeItem(storageKey);setHistory({rounds:[],error:""});
      if(saved) reset();
      say("Saved rounds cleared.");
    } catch {say("Could not clear browser storage.");}
  }
  return <div className="feedback">
    {!batch && <form className="card" onSubmit={begin}>
      <h2>Which method finds a better fit?</h2>
      <p>Enter a project idea. Rate the research evidence without seeing faculty names, scores or rankings. Each method contributes three profiles before search cutoffs. Shared profiles appear once, in shuffled order.</p>
      <label htmlFor="studyIdea">Your project idea</label>
      <textarea id="studyIdea" value={idea} maxLength={500} disabled={busy} required onChange={e=>setIdea(e.target.value)}
        placeholder="Describe your topic and what you want to build"/>
      <div className="between">
        <button type="button" className="link" disabled={busy} onClick={()=>setIdea(examples[0])}>Use example idea</button>
        <button className="primary" disabled={busy || !/[a-z0-9]/i.test(idea)}>Start blind test →</button>
      </div>
    </form>}
    {batch && <>
      <div className="between"><h2>{revealed?"Your comparison":"How well does each profile fit?"}</h2>
        <button className="outline" onClick={reset}>{revealed?"New round":"Cancel round"}</button></div>
      <p className="query">“{idea}”</p>
      {!revealed ? <>
        <div className="between"><small>Judge the topic match using the listed interests and any available paper titles. Publication matches are provisional.</small>
          <span className="score">{rated} / {grades.length} rated</span></div>
        <div className="ratingGrid">{batch.cards.map((card,i)=>
          <section key={i} className="card ratingCard">
            <div className="eyebrow">Profile {i+1}</div>
            <h3>{card.interests}</h3>
            {card.titles.length>0 ? card.titles.map(title=><p className="studyPaper" key={title}>{title}</p>):<small>No publication title met either search threshold.</small>}
            <div className="rating" role="group" aria-label={"Profile "+(i+1)+" relevance"}>{labels.map((label,g)=>
              <button key={label} aria-pressed={grades[i]===g} onClick={()=>setGrades(prev=>prev.map((old,j)=>i===j?g:old))}>{label}</button>)}</div>
          </section>)}</div>
        <div className="studyActions"><button className="primary" disabled={rated!==grades.length} onClick={()=>{reveal(true);window.scrollTo(0,0);}}>Reveal rankings →</button>
          <small>{rated===grades.length?"All profiles rated. You can review your choices before revealing.":"Rate every profile to reveal both rankings."}</small></div>
      </> : <>
        <div className="pair reveal">{evaluate(round).map(m=><div key={m.method}>
          <h3>{m.method}</h3>
          <strong>{m.strong} / 3</strong> strong matches · nDCG@3 <b>{metric(m.ndcg)}</b>
          <ol>{batch.ranks[m.method].map(i=><li key={i}>
            <b>Profile {i+1} · {labels[grades[i]]}</b><small>{batch.cards[i].interests}</small></li>)}</ol>
        </div>)}</div>
        {grades.every(g=>g===0) && <p>No positive ratings. The ranking score is undefined for this round.</p>}
        {!saved && <div className="studyActions">
          <button className="primary" onClick={save} disabled={!!history.error}>Save round locally</button>
          <button className="outline" onClick={reset}>Discard practice round</button>
        </div>}
      </>}
    </>}
    <div role="status">{message || history.error}</div>
    <p className="note">Only saved ratings and shuffled profile positions stay in this browser on this device. Your idea and faculty names are excluded from storage and CSV exports. Ratings do not change the search model.</p>
    <History rounds={history.rounds} clear={clear}/>
  </div>;
}
