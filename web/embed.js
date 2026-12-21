// English uncased WordPiece, mean pooling and unit normalization.
async function makeEncoder(ort, model, vocab, wasmPath){
  ort.env.wasm.numThreads=1;
  ort.env.wasm.wasmPaths=wasmPath;
  const session=await ort.InferenceSession.create(model,{executionProviders:['wasm']});
  const words=new Map(vocab.trim().split(/\r?\n/).map((x,i)=>[x,i]));
  return async text=>{
    let tokens=[101];
    for(const w of text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').match(/[a-z0-9]+|[^\sa-z0-9]/g)||[]){
      let i=0,parts=[];
      while(i<w.length){
        let k=w.length;
        while(k>i&&!words.has((i?'##':'')+w.slice(i,k))) k--;
        if(k===i){parts=[100];break}
        parts.push(words.get((i?'##':'')+w.slice(i,k)));i=k;
      }
      tokens.push(...parts);
      if(tokens.length>=159)break;
    }
    tokens=tokens.slice(0,159);tokens.push(102);
    const n=tokens.length,feed={};
    for(const name of session.inputNames){
      const a=name==='input_ids'?tokens:Array(n).fill(name==='attention_mask'?1:0);
      feed[name]=new ort.Tensor('int64',BigInt64Array.from(a,BigInt),[1,n]);
    }
    const out=(await session.run(feed))[session.outputNames[0]].data;
    const vec=Array(384).fill(0);
    out.forEach((v,i)=>vec[i%384]+=v);
    const length=Math.hypot(...vec);
    return vec.map(x=>x/length);
  }
}
if(typeof module!=='undefined')module.exports=makeEncoder;
