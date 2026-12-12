const marks=['E','D','C','B','A','S','SS','SSS'];
const thresholds=[0,32,44,56,68,80,90,97];
const bound=(n,max)=>Math.max(0,Math.min(n,max));

export function rateRun(correct,hp,questions){
  const score=Math.round(60*bound(correct,questions)/questions+40*bound(hp,100)/100);
  return {score,rank:marks[thresholds.findLastIndex(n=>score>=n)]};
}

export function progressFor(storage,mode,total){
  const key=`goblin-trials:campaign-v1:${mode}`;
  let value={unlocked:1,records:{}};
  try{
    const old=JSON.parse(storage?.getItem(key)??'1');
    const count=typeof old==='number'?old:old?.unlocked;
    value.unlocked=bound(Math.floor(count)||1,total)||1;
    for(const [index,record] of Object.entries(old?.records??{})){
      if(/^\d+$/.test(index)&&Number(index)<total&&marks.includes(record?.rank)&&Number.isFinite(record.score)){
        value.records[index]=record;
      }
    }
  }catch{}
  return {
    get unlocked(){return value.unlocked;},
    record(index){return value.records[index];},
    finish(index,correct,hp,questions){
      const result={...rateRun(correct,hp,questions),correct,hp,questions};
      const best=value.records[index];
      const improved=!best||result.score>best.score;
      if(improved)value.records[index]=result;
      value.unlocked=Math.min(total,Math.max(value.unlocked,index+2));
      try{storage?.setItem(key,JSON.stringify(value));}catch{}
      return {...result,improved};
    }
  };
}
