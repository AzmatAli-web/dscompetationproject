import React, {useLayoutEffect, useMemo, useRef, useState} from "react";
import {Icon} from "./Artwork";

const percent = value => (value * 100).toFixed(1).replace(/\.0$/, "") + "%";
const blues = ["#f0f4f9","#e0ecff","#c2dcff","#92bef8","#548ee0","#245fc4","#143e8d"];

function download(data) {
  const rows = [["year","topic","matched_titles","distinct_titles","share_percent","title_only_titles"]];
  for (const year of data.years) {
    year.cells.forEach(({count},i)=>rows.push([year.year, data.topics[i], count, year.total,
      (100*count/year.total).toFixed(2), year.titleOnly]));
  }
  const csv = rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  a.download = "project-trends.csv";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

function EvidenceList({year,topic,index,records,previous,onSearch,hasShortlist}) {
  const [filter,setFilter] = useState("");
  const {count,matches} = year.cells[index];
  const share = count/year.total;
  const earlier = previous?.cells[index].count;
  const term = filter.trim().toLowerCase();
  const shown = matches.filter(m=>{
    const p = records.get(m.id);
    return [p.title,p.faculty,p.session,m.term].some(x=>x.toLowerCase().includes(term));
  });
  return <aside className="card trendDetail" id="trend-detail" aria-labelledby="selectedTopic">
    <div aria-live="polite">
      <h2 id="selectedTopic" tabIndex={-1}>{topic} · {year.year}</h2>
      <div className="trendRate"><b>{percent(share)}</b> {count} of {year.total} titles</div>
      <div className="track"><i style={{width:share*100+"%"}}/></div>
      {previous && <p>In {previous.year}, {earlier} of {previous.total} titles matched ({percent(earlier/previous.total)}).</p>}
    </div>
    {year.titleOnly>0 && <small>Titles without a usable description in this year · {year.titleOnly} of {year.total}</small>}
    <h3>Matching projects</h3>
    {count===0 ? <p>No matches in the available text. Select another cell to explore other topics or years.</p> : <>
      <input type="search" value={filter} onChange={e=>setFilter(e.target.value)}
        placeholder="Filter by title, supervisor or term" aria-label="Filter matching projects"/>
      {hasShortlist && <small>Searching a title will clear your shortlist.</small>}
      {term && <small role="status">{shown.length} of {count} shown</small>}
      <div className="trendRecords" tabIndex={0} aria-label="Matching project list" role="region">
        {shown.map(m=>{
          const row=records.get(m.id);
          return <article key={m.id}>
            <h4>{row.title}</h4>
            <small>{row.faculty} · {row.session}</small>
            <p>“<b>{m.term}</b>” in {m.inTitle?"title":"description"}{row.placeholder?" · Title only":""}</p>
            <button className="link" onClick={()=>onSearch(row.title)}>Find matches for this title <Icon name="arrow" size={15}/></button>
          </article>;
        })}
        {!shown.length && <button className="link" onClick={()=>setFilter("")}>Clear filter</button>}
      </div>
    </>}
  </aside>;
}

export function Trends({data,visible,onSearch,hasShortlist}) {
  const {topics,years} = data;
  const records = useMemo(()=>new Map(data.records.map(p=>[p.id,p])),[data]);
  const order = useMemo(()=>{
    const sums = topics.map((_,i)=>years.reduce((n,y)=>n+y.cells[i].count,0));
    return topics.map((_,i)=>i).sort((a,b)=>sums[b]-sums[a]);
  },[data]);
  const [index,setIndex] = useState(()=>Math.max(0,topics.indexOf("AI & ML")));
  const [column,setColumn] = useState(()=>years.reduce((best,y,j)=>
    y.cells[index].count>=years[best].cells[index].count?j:best,0));
  const [metric,setMetric] = useState("Count");
  const viewport = useRef(null);
  const byShare = metric==="Share";
  const max = Math.max(1,...years.flatMap(y=>y.cells.map(c=>c.count)));
  const year = years[column];
  const chosen = year?.cells[index];
  useLayoutEffect(()=>{
    if (!visible) return;
    const panel=viewport.current;
    if (!panel) return;
    function revealYear() {
      const active=panel.querySelector('[aria-pressed="true"]');
      if (!active) return;
      const cell=active.getBoundingClientRect();
      const frame=panel.getBoundingClientRect();
      const left=frame.left+panel.querySelector("th").offsetWidth+6;
      if (cell.left<left || cell.right>frame.right-2) {
        panel.scrollLeft+=(cell.left+cell.right-left-frame.right)/2;
      }
    }
    revealYear();
    const observer = new ResizeObserver(revealYear);
    observer.observe(panel);
    return ()=>observer.disconnect();
  },[visible,column]);
  if (!year) return <p>No projects available.</p>;
  function choose(i,j) {setIndex(i);setColumn(j);}
  function move(e,i,j) {
    const row=order.indexOf(i);
    const next={ArrowLeft:[i,j-1],ArrowRight:[i,j+1],
      ArrowUp:[order[row-1],j],ArrowDown:[order[row+1],j]}[e.key];
    if (!next) return;
    e.preventDefault();
    const cell=viewport.current.querySelector('[data-cell="'+next.join("-")+'"]');
    if (cell) {
      choose(...next);
      cell.focus({preventScroll:true});
      cell.scrollIntoView({block:"nearest",inline:"center"});
    }
  }
  return <section className="trends">
    <div className="pageTitle between">
      <div><div className="eyebrow">Past projects</div><h1>Project trends</h1>
        <p>Select a cell to see which projects mention a topic and which words matched.</p>
      </div>
      <button className="outline" onClick={()=>download(data)}>Export trends CSV</button>
    </div>
    <div className="trendGrid">
      <div className="card trendMatrix">
        <div className="between">
          <h2>Topics by year</h2>
          <div className="switch" role="group" aria-label="Heatmap values">
            {["Count","Share"].map(m=><button key={m} aria-pressed={metric===m} onClick={()=>setMetric(m)}>{m}</button>)}
          </div>
        </div>
        <p>{byShare?"Share of distinct titles that match a topic in each year.":"Number of distinct titles that match a topic in each year."} The number below each year is its total.</p>
        <div className="yearPicker">
          <button className="link" disabled={!column} onClick={()=>setColumn(column-1)}>← Earlier</button>
          <b>{year.year}</b>
          <button className="link" disabled={column===years.length-1} onClick={()=>setColumn(column+1)}>Later →</button>
        </div>
        <div className="yearScroll" ref={viewport}>
          <table aria-label="Project topics by year. Use arrow keys to move between cells.">
            <thead><tr><th scope="col">Topic<small>Titles</small></th>
              {years.map(y=><th key={y.year} scope="col">{y.year}<small>{y.total}</small></th>)}
            </tr></thead>
            <tbody>{order.map(i=><tr key={topics[i]}>
              <th scope="row">{topics[i]}</th>
              {years.map((y,j)=>{
                const n=y.cells[i].count, ratio=n/y.total;
                const level=Math.ceil((byShare?ratio:n/max)*(blues.length-1));
                const active=i===index && j===column;
                const label=topics[i]+", "+y.year+", "+n+" of "+y.total+" titles ("+percent(ratio)+")";
                return <td key={y.year}><button style={{background:blues[level],color:level>=5?"white":"#102c54"}}
                  aria-label={label} title={label} aria-pressed={active} data-cell={i+"-"+j}
                  onClick={()=>choose(i,j)} onKeyDown={e=>move(e,i,j)} tabIndex={active?0:-1}>
                  {byShare?Math.round(100*ratio)+"%":n}
                </button></td>;
              })}
            </tr>)}</tbody>
          </table>
        </div>
        <div className="scale">0{byShare?"%":""}{blues.map(c=><i key={c} style={{background:c}}/>)}{byShare?"100%":max}</div>
        <button className="jump link" onClick={()=>document.getElementById("selectedTopic").focus()}>
          {topics[index]} · {year.year} · View {chosen.count} {chosen.count===1?"match":"matches"} ↓
        </button>
      </div>
      <EvidenceList key={index+"-"+column} {...{year,index,records,onSearch,hasShortlist}}
        topic={topics[index]} previous={year.year==="Undated"?null:years[column-1]}/>
    </div>
    <p className="note">R checks topic keywords in titles and available descriptions. A title can match several topics and counts once per year.
      Small or incomplete years can give misleading percentages. These figures describe the local archive.</p>
  </section>;
}
