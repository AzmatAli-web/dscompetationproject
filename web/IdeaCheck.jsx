import React, {useState} from "react";
import {Icon} from "./Artwork";
import {score} from "./Explore";

// These are discussion prompts, never claims about what a project implemented.
function nextQuestion(term, titleOnly) {
  const label=term && term.charAt(0).toUpperCase()+term.slice(1);
  if (titleOnly) return "Ask for the original report. Which users, data and evaluation methods did the team actually cover?";
  if (!term) return "Which user group or dataset would make your version different? Compare both approaches on the same task and report the error rate.";
  if (/^(flutter|android|react|ios|web|mobile)$/.test(term))
    return "Would using "+(term==="ios"?"iOS":label)+" help users finish the task faster? Test the same workflow on two interfaces and compare time and errors.";
  if (/^(offline|connectivity|bandwidth)$/.test(term))
    return "What happens when the connection drops? Compare task completion and lost updates with and without offline support.";
  if (/^(urdu|pashto|english|multilingual|languages?)$/.test(term))
    return "How well would it work for "+label+" speakers? Compare error rates on a reviewed sample in each language.";
  if (/^(privacy|private|secure|security)$/.test(term))
    return "Which personal data could stay on the device? Compare how much data each design sends and how long a task takes.";
  if (/^(sensors?|iot|wearable|devices?)$/.test(term))
    return "What would the device add? Compare the same task with and without sensor data and measure errors and battery use.";
  return "What role would “"+term+"” play in your project? Define a baseline without that change, then compare one measurable outcome.";
}

function Summary({check}) {
  if (check.sameTitle) return <p className="checkCaution">An archived title matches your wording. Review “{check.sameTitle}” before proposing the same scope.</p>;
  if (check.terms.length<2) return <p className="checkCaution">Add the problem, intended users and method for a more specific comparison.</p>;
  if (check.allCount>0) return <p className="checkCaution">At least one record contains every key term. Compare the users, data and outcomes before deciding what to change.</p>;
  if (!check.aboveCutoff) return null;
  const words=check.terms.length<=4 ? check.terms.map(t=>"“"+t.term+"”").join(", ") : "all "+check.terms.length+" key terms";
  return <p className="checkInterpretation">Related projects surfaced, but no single record contains {words} together.</p>;
}

function Excerpt({item}) {
  return <blockquote>{item.excerpt.split(/([A-Za-z0-9]+)/).map((word,i)=>
    item.shared.includes(word.toLowerCase())?<mark key={i}>{word}</mark>:word)}</blockquote>;
}

function Details({item,terms,pin,setPin}) {
  const missing = terms.filter(t=>!item.shared.includes(t.term));
  const [focus,setFocus] = useState(pin?.item.id===item.id ? pin.focus : missing[0]?.term);
  const question = nextQuestion(focus,item.titleOnly);
  const pinned = pin?.item.id===item.id && pin.focus===focus;
  return <article className="card checkDetail">
    <div className="between top"><h2>{item.title}</h2><span className="score">Cosine {score(item.cosine)}</span></div>
    <p>{item.faculty} · {item.session}</p>
    {item.titleOnly ? <p className="checkCaution">Only the title is available. The description and implementation are unknown.</p> :
      item.excerpt!==item.title ? <Excerpt item={item}/> :
        <small>The title was the closest match. The word check also covers the available description.</small>}
    {terms.length>0 && <>
      <h3>Shared terms</h3>
      {item.shared.length ? <div className="checkWords">{item.shared.map(w=><span key={w}>{w}</span>)}</div> :
        <p>No normalized terms in common. Similar meanings can use different words.</p>}
      <h3>{item.titleOnly?"Missing from the title":"Not mentioned in this record"}</h3>
      {missing.length ? <>
        <p>{item.titleOnly?"":"Select a term to investigate. "}Each count covers all distinct projects mentioning that term in the archive.</p>
        <div className="checkWords">{missing.map(({term,count})=>item.titleOnly ?
          <span key={term}>{term} · {count}</span> :
          <button key={term} aria-pressed={focus===term} onClick={()=>setFocus(term)}>{term} <b>{count}</b></button>)}</div>
      </> : <p>All the terms checked appear in this record. Compare the actual scope and results.</p>}
    </>}
    <div className="checkQuestion">
      <h3>How could your idea differ?</h3>
      <p aria-live="polite">{question}</p>
      <button className="outline" aria-pressed={pinned} onClick={()=>setPin(pinned?null:{item,question,focus,missing:missing.map(t=>t.term)})}>
        <Icon name="save" size={16}/>{pinned?"Remove from brief":pin?"Replace comparison in brief":"Add comparison to brief"}
      </button>
    </div>
  </article>;
}

export function IdeaCheck({result,stats,selected,setSelected,pin,setPin}) {
  const {projects,check,mode}=result;
  const method=mode==="hybrid"?"Hybrid":"MiniLM";
  const item=projects.find(p=>p.id===selected) || projects[0];
  return <section className="ideaCheck">
    <h2>Idea check</h2>
    <p>“{result.idea}”</p>
    <div className="checkSummary">
      <div><small>Same title</small><strong>{check.sameTitle?"Found":"No match"}</strong></div>
      <div><small>All key terms together</small><strong>{check.allCount===null?"No key terms":check.allCount+" of "+stats.projects}</strong></div>
      <div><small>{method} score ≥ {check.cutoff}</small><strong>{check.aboveCutoff} of {stats.projects}</strong></div>
    </div>
    <Summary check={check}/>
    <p className="hint">A missing word can reflect different wording or an incomplete record. This check cannot establish originality.</p>
    {item ? <div className="checkLayout">
      <div className="checkList">
        <h3>Closest projects</h3>
        <small>Ranked by {method} · {projects.length} shown</small>
        <select aria-label="Project to compare" value={item.id} onChange={e=>setSelected(e.target.value)}>
          {projects.map((p,i)=><option key={p.id} value={p.id}>{i+1}. {p.title} · {score(p.score)}</option>)}
        </select>
        {projects.map((p,i)=><button key={p.id} aria-pressed={p.id===item.id} onClick={()=>setSelected(p.id)}>
          <span>{i+1}</span><span>{p.title}</span><b>{score(p.score)}</b>
        </button>)}
      </div>
      <Details key={item.id} {...{item,terms:check.terms,pin,setPin}}/>
    </div> : <div className="card"><h3>No project reached the search threshold</h3>
      <p>Try a shorter description or switch the search method. Check the Term overlap tab for individual keywords.</p></div>}
    <details><summary>How the comparison works</summary>
      <p>R compares titles ignoring case and extra spaces. It removes common words and normalizes grading terms. All remaining terms must occur in a single listing to count toward “All key terms together”. Repeated titles count once. The excerpt highlights literal spellings only. Shared terms can also occur elsewhere in the listing.</p>
      <p>The ranking uses the best single title or description passage for each project. Cosine measures similarity in meaning. Hybrid also considers words and phrases. Neither score is an originality percentage.</p>
      {result.query!==result.idea && <p>Ranking used “{result.query}”. The title and term checks use your original input.</p>}
      <p>Discussion questions come from templates. Verify the actual implementation with the earlier team. {stats.titleOnly} archive records have no usable description.</p>
    </details>
  </section>;
}

export function ComparisonBrief({pin}) {
  if (!pin) return null;
  const {item,missing,question}=pin;
  return <article>
    <h3>Idea comparison</h3>
    <b>{item.title}</b>
    <p>{item.session} · {item.faculty} · Cosine {score(item.cosine)}</p>
    {item.shared.length>0 && <p>Shared terms · {item.shared.join(", ")}</p>}
    {missing.length>0 && <p>Unmentioned terms · {missing.join(", ")}</p>}
    <p>{item.titleOnly?"Only the title was available. ":""}Missing terms cannot establish originality.</p>
    <p><b>Question for discussion</b> · {question}</p>
  </article>;
}
