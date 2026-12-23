import {IdeaCheck, ComparisonBrief} from "./IdeaCheck";
import {Trends} from "./Trends";
import {Brand, Icon, Landscape} from "./Artwork";
import {Feedback} from "./Feedback";
import React, {useEffect, useState} from "react";
import {createRoot} from "react-dom/client";
import {ResearchMap, Evaluation, Methods, Overlap, score} from "./Explore";

let encoder;
async function load() {
  const response = await fetch("/vocab.txt");
  if (!response.ok) throw Error("Unable to load the local vocabulary.");
  return makeEncoder(ort, "/mini.onnx", await response.text(), location.origin + "/");
}

async function request(input, endpoint, mode) {
  encoder = encoder || load().catch(error => {encoder = null; throw error;});
  let query = input.replace(/\bgraded system\b/gi, "grading system");
  if (/\b(marks?|marking|scores?|scoring|evaluates?|assess|assesses|checks?)\b/i.test(query) &&
      /\b(answers?|homework|papers?|quizzes|tests?|assignments?|exams?|essays?|submissions?)\b/i.test(query)) {
    query = "grading system " + query;
  }
  query = query.slice(0,500);
  const v = await (await encoder)(query);
  const response = await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({idea:query,v,mode,original:endpoint==="/match"?input:undefined})});
  if (!response.ok) throw Error("Search failed. Check the R console and try again.");
  return {data:await response.json(),query};
}

const examples = ["Wireless sensor networks for smart farming", "Automated grading system using Flutter", "Cloud security and intrusion detection"];
const methodName = mode => mode === "hybrid" ? "Hybrid" : "MiniLM";
function Paper({url, title}) {
  return /^https:\/\/openalex\.org\/W\d+$/.test(url) ?
    <a href={url} target="_blank" rel="noreferrer">{title} ↗</a> : <span>{title}</span>;
}

function Evidence({item,mode}) {
  return <details><summary>Why this match?</summary>
    <div className="signals">
      <span>Cosine <b>{score(item.cosine)}</b></span>
      <span>Keyword coverage <b>{Math.round(item.coverage*100)}%</b></span>
      <span>Shared phrase <b>{item.phrase?"Yes":"No"}</b></span>
    </div>
    <small>{mode==="semantic"?"Only cosine similarity affects this score.":"60% cosine similarity, 25% weighted keyword coverage and 15% for a shared phrase."}</small>
  </details>;
}

function Candidate({person,chosen,toggle,mode,full}) {
  const selected = chosen.includes(person);
  const initials = person.name.replace(/^(dr|prof|mr|ms)\.?\s+/i,"").split(/\s+/).filter(Boolean);
  return <article className={full?"card candidate comparison":"candidate"}>
    <div className="person">
      <span className="initials" aria-hidden="true">{initials[0]?.[0]}{initials.length>1 && initials.at(-1)[0]}</span>
      <div><h3>{person.name}</h3><p>{person.interests}</p>
        {full && <small>{person.papers} provisional publication matches</small>}
      </div>
    </div>
    <div className="evidence">
      {person.links.length>0 ? <>
        <div className="field">Related research</div>
        {person.links.slice(0,full?2:1).map(p=><div className="paper" key={p.url}><Paper {...p}/></div>)}
      </> : <small>Only listed interests met the search threshold.</small>}
      {!full && <Evidence item={person} mode={mode}/>}
    </div>
    <div className="candidateActions">
      <div className="matchScore">Match score <b>{score(person.score)}</b></div>
      <button className="save" aria-pressed={selected} disabled={!selected && chosen.length>=3} onClick={()=>toggle(person)}>
        <Icon name="save" size={16}/>{selected?(full?"Remove from shortlist":"Shortlisted"):"Shortlist"}
      </button>
    </div>
  </article>;
}

function Project({item,idea,mode,compare}) {
  return <article className="card project">
    <div className="between top"><h3>{item.title}</h3><span className="score">{score(item.score)}</span></div>
    <p>{item.faculty} · {item.session}</p>
    {item.excerpt!==item.title && <blockquote>{item.excerpt}</blockquote>}
    {item.titleOnly && <small>Only the title is available for this listing.</small>}
    {/\bflutter\b/i.test(idea) && <small>{item.flutter?"Flutter mentioned in this project":"Flutter not listed in this project"}</small>}
    <Evidence item={item} mode={mode}/>
    <button className="link" onClick={()=>compare(item.id)}>Compare with my idea <Icon name="arrow" size={15}/></button>
  </article>;
}

function Brief({result,chosen,pin}) {
  return <section className="printOnly">
    <div className="eyebrow">CUI Abbottabad · FYP Supervisor Finder</div>
    <h1>Supervisor meeting brief</h1>
    <h2>{result.idea}</h2>
    <p>{methodName(result.mode)} search · Higher scores indicate stronger matches. Confirm authorship and availability with the department.</p>
    <h3>Faculty shortlist</h3>
    {!chosen.length && <p>No candidates shortlisted.</p>}
    {chosen.map(p=><article key={p.name}>
      <b>{p.name} · {score(p.score)}</b><p>{p.interests}</p>
      {p.links.map(link=><p key={link.url}>{link.title} · {link.url}</p>)}
    </article>)}
    <h3>Closest past projects</h3>
    {result.projects.slice(0,3).map(p=><article key={p.id}><b>{p.title}</b><p>{p.faculty} · {p.session} · {score(p.score)}</p></article>)}
    {!result.projects.length && <p>No projects met the threshold.</p>}
    <ComparisonBrief pin={pin}/>
    <h3>Questions for the meeting</h3>
    <p>How should we distinguish this idea from earlier work? Which dataset and baseline would make the outcome measurable? Are you available to supervise this semester?</p>
  </section>;
}

function Results({result,stats,chosen,setChosen,tab,setTab,selected,setSelected,pin,setPin}) {
  function compare(id) {
    setSelected(id);
    setTab("Idea check");
    requestAnimationFrame(()=>document.querySelector(".resultTabs [aria-pressed=true]")?.focus());
  }
  const toggle = p => setChosen(chosen.includes(p)?chosen.filter(c=>c!==p):[...chosen,p].slice(0,3));
  const tabs = ["Supervisors","Past projects","Idea check","Term overlap","Rankings","Shortlist"];
  return <>
    <div className="sectionHead between"><h1>Search results</h1><button className="outline" onClick={()=>window.print()}><Icon name="printer" size={16}/>Print brief / PDF</button></div>
    <div className="tabs resultTabs">
      {tabs.map(name=><button aria-pressed={tab===name} key={name} onClick={()=>setTab(name)}>{name==="Shortlist" && <Icon name="save" size={16}/>}{name}
        {name==="Shortlist" && <b>{chosen.length}</b>}</button>)}
    </div>
    {tab==="Supervisors" && <>
      <p className="hint">Shortlist up to three faculty members to compare. Scores reflect similarity to listed interests or publication titles.</p>
      <div className="facultyList">{result.people.map(person=><Candidate key={person.name} {...{person,chosen,toggle}} mode={result.mode}/>)}</div>
      {!result.people.length && <div className="card"><h3>No faculty met the threshold.</h3><p>Try a research topic such as “wireless networks” or look at previous supervisors.</p><button className="outline" onClick={()=>setTab("Past projects")}>Show past projects</button></div>}
    </>}
    {tab==="Past projects" && <div className="projectList">
      {result.projects.map(item=><Project key={item.id} item={item} mode={result.mode} idea={result.idea} compare={compare}/>)}
      {!result.projects.length && <div className="card">No project met the threshold. Try a different method or a shorter idea.</div>}
    </div>}
    {tab==="Idea check" && <IdeaCheck {...{result,stats,selected,setSelected,pin,setPin}}/>}
    {tab==="Term overlap" && <Overlap result={result} stats={stats}/>}
    {tab==="Rankings" && <Methods result={result}/>}
    {tab==="Shortlist" && <>
      {chosen.length===0 ? <div className="card"><h3>Choose candidates to compare</h3><p>Add up to three people from the Supervisors tab for this idea.</p><button className="outline" onClick={()=>setTab("Supervisors")}>Choose supervisors</button></div> :
        <><p className="hint">Your choices are included in the meeting brief. Running another search clears this shortlist.</p>
        <div className="cards">{chosen.map(person=><Candidate full key={person.name} {...{person,chosen,toggle}} mode={result.mode}/>)}</div></>}
    </>}
  </>;
}

function Totals({stats}) {
  return <div className="totals">
    {[[stats?.faculty,"Faculty","people"],[stats?.projects,"Past projects","folder"],[stats?.works,"Publications","book"]].map(([n,label,icon])=>
      <div key={label}><Icon name={icon}/><b>{n??"–"}</b><span>{label}</span></div>)}
  </div>;
}

function App() {
  const [lab,setLab] = useState("Title retrieval");
  const [page,go] = useState("Find");
  const [idea,setIdea] = useState("");
  const [mode,setMode] = useState("hybrid");
  const [stats,setStats] = useState(null);
  const [result,setResult] = useState(null);
  const [message,notify] = useState("");
  const [busy,setBusy] = useState(false);
  const [chosen,setChosen] = useState([]);
  const [selected,setSelected] = useState(null);
  const [pin,setPin] = useState(null);
  const [tab,setTab] = useState("Supervisors");
  useEffect(()=>{
    fetch("/stats").then(res=>res.json()).then(setStats).catch(()=>notify("Could not reach R. Start the server and reload this page."));
  },[]);
  function navigate(p) {go(p); window.scrollTo(0,0);}
  function openStudy() {setLab("Supervisor feedback");navigate("Model lab");}
  async function search(value) {
    if (busy || !stats || !/[a-z0-9]/i.test(value)) return;
    const input = value.trim().slice(0,500);
    document.getElementById("idea")?.setCustomValidity("");
    setIdea(input);
    navigate("Find"); setBusy(true);
    notify(encoder ? "Searching…" : "Loading MiniLM locally…");
    try {
      const {data,query} = await request(input,"/match",mode);
      setResult({...data,idea:input,mode,query});
      setTab(data.people.length ? "Supervisors" : "Past projects");
      setChosen([]); setPin(null); setSelected(null); notify("");
    } catch(error) { notify(error.message); }
    finally {setBusy(false);}
  }
  const changed = result && (idea.trim()!==result.idea || mode!==result.mode);
  return <>
    <div className="screen">
      <header><div className="shell between">
        <button className="brand" disabled={busy} onClick={()=>navigate("Find")}><Brand/>FYP Finder</button>
        <nav aria-label="Main">{["Find","Research map","Trends","Model lab"].map((p,i)=>
          <button key={p} disabled={busy} aria-current={page===p?"page":undefined} onClick={()=>navigate(p)}>
            <Icon name={["find","map","trends","lab"][i]}/>{p}
          </button>)}</nav>
        <div className="campus"><Icon name="school" size={19}/>CUI Abbottabad</div>
      </div></header>
      <main>
        {page==="Find" && !result && <section className="hero">
          <Landscape/>
          <div className="shell">
            <div className="eyebrow">Computer Science</div>
            <h1>Find your FYP supervisor</h1>
            <p>Match your project idea with faculty research and past projects.</p>
            <Totals stats={stats}/>
          </div>
        </section>}
        <div className="shell">
        {page==="Find" && <>
          <form className={result?"finder compact":"finder landing"} onSubmit={e=>{e.preventDefault();search(idea);}}>
            <div className="between labelRow">
              <label htmlFor="idea">Your project idea</label>
              <small>{idea.length} / 500</small>
            </div>
            <textarea id="idea" required value={idea} disabled={busy} maxLength={500}
              placeholder="For example, detect crop diseases from leaf images using a mobile app"
              onChange={e=>{
                const value=e.target.value;
                e.target.setCustomValidity(value && !/[a-z0-9]/i.test(value)?"Enter a project idea in English.":"");
                setIdea(value);
              }}
              onKeyDown={e=>{if(e.key==="Enter" && (e.ctrlKey || e.metaKey))e.currentTarget.form.requestSubmit();}}/>
            <div className="controls">
              <div className="method"><Icon name="sliders" size={17}/>
                <select aria-label="Ranking method" disabled={busy} value={mode} onChange={e=>setMode(e.target.value)}>
                  <option value="hybrid">Hybrid · Meaning + keywords</option><option value="semantic">MiniLM · Meaning only</option>
                </select>
                <Icon name="down" size={16}/>
              </div>
              <button className="primary" disabled={busy || !stats}>
                <Icon name="find" size={19}/>{busy?"Searching…":"Find matches"}
              </button>
            </div>
          </form>
          {result && <div className="between edit">
            <small>{changed?"Showing previous results for “"+result.idea+"” · "+methodName(result.mode):(chosen.length || pin)?"A new search clears your shortlist and comparison.":"Change your idea or method to run a new search."}</small>
            <button className="link" type="button" disabled={busy} onClick={()=>{setResult(null);setChosen([]);setPin(null);setSelected(null);setIdea("");notify("");document.getElementById("idea").setCustomValidity("");window.scrollTo(0,0);}}>
              <Icon name="reset" size={15}/>Start over
            </button>
          </div>}
          <div role="status">{message && <div className="status">{message}</div>}</div>
          {!result && stats && <div className="discover">
            <section className="samples">
              <h2>Example searches</h2>
              <div className="examples">{examples.map((s,i)=>
                <button key={s} disabled={busy} onClick={()=>search(s)}>
                  <span><Icon name={["plant","grade","shield"][i]} size={20}/></span>
                  {s}<Icon name="diagonal" size={17}/>
                </button>)}
              </div>
              <div className="blindInvite">Compare search methods
                <button type="button" disabled={busy} onClick={openStudy}>Try a blind test →</button>
              </div>
            </section>
            <section className="side">
              <div className="between"><h2>Research map</h2>
                <button className="link" disabled={busy} onClick={()=>navigate("Research map")}>Open map <Icon name="arrow" size={16}/></button>
              </div>
              <ResearchMap stats={stats} onSearch={search} preview/>
            </section>
            <Totals stats={stats}/>
          </div>}
          {result && !busy && <Results key={result.idea+result.mode} {...{result,stats,chosen,setChosen,tab,setTab,selected,setSelected,pin,setPin}}/>}
        </>}
        {page==="Research map" && stats && <ResearchMap stats={stats} onSearch={search}/>}
        {stats && <div hidden={page!=="Trends"}>
          <Trends data={stats.trends} visible={page==="Trends"} onSearch={search} hasShortlist={chosen.length>0}/>
        </div>}
        {page==="Model lab" && stats && <div className="tabs labTabs">
          {["Title retrieval","Supervisor feedback"].map(label=>
            <button key={label} aria-pressed={lab===label} onClick={()=>setLab(label)}>{label}</button>)}
        </div>}
        {page==="Model lab" && stats && lab==="Title retrieval" && <Evaluation {...{stats,result}}/>}
        {stats && <div hidden={page!=="Model lab" || lab!=="Supervisor feedback"}>
          <Feedback request={request} examples={examples}/>
        </div>}
        {!stats && page!=="Find" && <p>{message || "Loading data…"}</p>}
        </div>
      </main>
      <footer className="shell between"><span>CUI Abbottabad · Computer Science</span><span>Confirm publication authorship and supervision availability with the department.</span></footer>
    </div>
    {result && page==="Find" && <Brief {...{result,chosen,pin}}/>}
  </>;
}
createRoot(document.getElementById("root")).render(<App/>);
