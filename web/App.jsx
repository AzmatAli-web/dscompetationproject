import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

let encoder;
async function load() {
  const response = await fetch("/vocab.txt");
  if (!response.ok) throw Error("Unable to load the local vocabulary.");
  return makeEncoder(ort, "/mini.onnx", await response.text(), location.origin + "/");
}

const examples = ["Automated grading system using Flutter", "UAV forest monitoring", "Parking management and ticketing"];

function Result({ item, idea, mode }) {
  const project = !!item.title;
  const paper = /^https:\/\/openalex\.org\/W\d+$/.test(item.url);
  return <article>
    <div className="row">
      <div>
        <h3>{item.title || item.name}</h3>
        {project ? <p>{item.faculty} · {item.session}</p> :
          <p>{paper ? <a href={item.url} target="_blank" rel="noreferrer">{item.text} ↗</a> : item.text}</p>}
      </div>
      <div className="score">{item.score.toFixed(3)}<small>Score</small></div>
    </div>
    {project && /\bflutter\b/i.test(idea) && <small>{item.flutter ? "Flutter mentioned" : "Flutter not listed"}</small>}
    {project && item.excerpt !== item.title && <blockquote>{item.excerpt}</blockquote>}
    <details>
      <summary>Why this match?</summary>
      <p>Cosine similarity {item.cosine.toFixed(3)} · Keyword coverage {Math.round(item.coverage * 100)}% · {item.phrase ? "Shared phrase" : "No shared phrase"}</p>
      <small>{mode === "semantic" ? "Only cosine similarity affects this score." :
        "The score combines 60% cosine similarity, 25% keyword coverage and 15% for a shared phrase."}</small>
    </details>
  </article>;
}

function App() {
  const [idea, setIdea] = useState("");
  const [mode, setMode] = useState("hybrid");
  const [stats, setStats] = useState(null);
  const [data, setData] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    fetch("/stats").then(res => res.json()).then(setStats).catch(() => setStats(null));
  }, []);
  function reset() { setData(null); setMessage(""); }
  async function search(event) {
    event.preventDefault();
    setBusy(true);
    setData(null);
    setMessage(encoder ? "Searching…" : "Loading MiniLM on your device…");
    try {
      encoder = encoder || await load();
      let query = idea.trim().replace(/\bgraded system\b/gi, "grading system");
      if (/\b(marks?|marking|scores?|scoring|evaluates?|assess|assesses|checks?)\b/i.test(query) &&
          /\b(answers?|homework|papers?|quizzes|tests?|assignments?|exams?|essays?|submissions?)\b/i.test(query)) {
        query = "grading system " + query;
      }
      query = query.slice(0, 500);
      const v = await encoder(query);
      const response = await fetch("/match", {
        method: "POST", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({idea: query, v, mode})
      });
      if (!response.ok) throw Error("Search failed. Check the R console and try again.");
      setData(await response.json());
      setMessage("");
    } catch (error) {
      setMessage(error.message);
    } finally { setBusy(false); }
  }
  return <main>
    <header className="row">
      <b><span className="mark" aria-hidden="true">F</span> FYP Supervisor Finder</b>
      <a href="/heatmap.png" target="_blank" rel="noreferrer">Topic heatmap ↗</a>
    </header>
    <div className="intro">
      <span className="overline">CUI Abbottabad · Computer Science</span>
      <h1>Who works on your idea?</h1>
      <p>{stats ? "Explore " + stats.projects + " past project titles, " + stats.faculty + " faculty profiles and " + stats.works + " titled publications." : "Explore past projects and faculty research."}</p>
    </div>
    <form onSubmit={search}>
      <label htmlFor="idea">Describe your final year project</label>
      <textarea id="idea" maxLength={500} required disabled={busy} value={idea}
        placeholder="What problem will you solve, and how?"
        onChange={e => { setIdea(e.target.value); reset(); }}/>
      <div className="row controls">
        <select aria-label="Ranking method" value={mode} disabled={busy} onChange={e => {setMode(e.target.value); reset();}}>
          <option value="hybrid">Hybrid · Meaning + keywords</option>
          <option value="semantic">MiniLM · Meaning only</option>
        </select>
        <button className="submit" disabled={busy || !/[a-z0-9]/i.test(idea)}>Find matches →</button>
      </div>
    </form>
    <div className="examples">{examples.map(example =>
      <button key={example} disabled={busy} onClick={() => {setIdea(example); reset();}}>{example}</button>)}</div>
    <div aria-live="polite">
      {message && <p className="message">{message}</p>}
      {data && [["projects", "Past projects and supervisors"], ["people", "Related faculty research"]].map(([key, title]) =>
        <section key={key}>
          <h2>{title}</h2>
          {data[key].length === 0 && <p>No close matches. Try a specific task or topic.</p>}
          {data[key].map(item => <Result key={item.title || item.name} item={item} idea={idea} mode={mode}/>)}
        </section>)}
    </div>
    <footer>Search runs locally. Scores measure similarity. Confirm authorship and supervisor availability with the department.</footer>
  </main>;
}

createRoot(document.getElementById("root")).render(<App/>);
