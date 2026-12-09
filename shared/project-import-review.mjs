// Read-only review: never creates inventory or grants publication.
export function reviewProjectImport(input) {
  const fail = message => { throw new Error(message); };
  const obj = (v, label) => v && typeof v === 'object' && !Array.isArray(v) ? v : fail(`${label} must be an object`);
  const arr = (v, label) => Array.isArray(v) && v.length > 0 && v.length <= 10000 ? v : fail(`${label} must be a non-empty bounded array`);
  const str = (v, label) => typeof v === 'string' && v.trim() && v.length <= 500 ? v.trim() : fail(`${label} is invalid`);
  const num = (v, label) => typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 1e8 ? v : fail(`${label} is invalid`);
  const floor = (v, label) => Number.isInteger(v) && v >= -20 && v <= 200 ? v : fail(`${label} is invalid`);
  const page = (v, label) => Number.isInteger(v) && v > 0 && v <= 100000 ? v : fail(`${label} is invalid`);
  const near = (a,b) => Math.abs(a-b) < 0.015;
  const round = v => Math.round(v*100)/100;
  const asset = (v,label) => { const p=str(v,label); if(!/^assets\/[a-zA-Z0-9][a-zA-Z0-9_.-]*\.(webp|png|jpe?g)$/i.test(p)||p.includes('..')) fail(`${label} is not a safe local image path`); return p; };
  const doc = obj(input, 'Import');
  if(doc.schema_version !== '1.0') fail('Unsupported import schema');
  const project = obj(doc.project,'Project');
  const name = str(project.name,'Project name');
  const source = str(project.source_file,'Source file');
  const sourcePages = page(project.source_pages,'Source page count');
  const sourcePage = (v,label) => { const p=page(v,label); if(p>sourcePages) fail(`${label} exceeds source page count`); return p; };
  const assets = new Set([asset(project.hero,'Project image')]);
  const layouts = new Map();
  for(const raw of arr(doc.unit_types,'Unit types')) {
    const t=obj(raw,'Unit type'), id=str(t.type_id,'Type ID');
    if(layouts.has(id)) fail(`Duplicate type ${id}`);
    const net=num(t.net_m2,'Net area'), total=num(t.total_m2,'Total area');
    if(net>total) fail(`Net area exceeds total for ${id}`);
    if(t.price!==null||t.currency!==null||t.availability!=='unknown') fail(`Unverified commercial data on ${id}`);
    sourcePage(t.source_page,'Type source page');
    const plans=arr(t.plans,'Unit plans').map(rawPlan=>{
      const p=obj(rawPlan,'Plan');
      const n=num(p.net_m2,'Plan net'), a=num(p.total_m2,'Plan total');
      if(n>a) fail(`Plan net exceeds total for ${id}`);
      assets.add(asset(p.image,'Plan image'));
      sourcePage(p.source_page,'Plan source page');
      return {floor:p.floor===null?null:floor(p.floor,'Plan floor'),net:n,total:a};
    });
    if(!near(plans.reduce((s,p)=>s+p.net,0),net)||!near(plans.reduce((s,p)=>s+p.total,0),total)) fail(`Level areas do not match ${id}`);
    if(plans.length>1&&(plans.some(p=>p.floor===null)||new Set(plans.map(p=>p.floor)).size!==plans.length)) fail(`Invalid duplex levels for ${id}`);
    layouts.set(id,{net,total,rooms:str(t.rooms,'Room label'),plans});
  }
  const ids=new Set(), units=[], positions=new Set();
  for(const raw of arr(doc.proposed_inventory,'Inventory')) {
    const u=obj(raw,'Unit'), id=str(u.unit_id,'Proposed unit ID'), typeId=str(u.type_id,'Type ID');
    if(ids.has(id)) fail(`Duplicate unit ${id}`);
    ids.add(id);
    const t=layouts.get(typeId);
    if(!t) fail(`Unknown type ${typeId}`);
    if(u.price!==null||u.currency!==null||u.availability!=='unknown'||u.id_is_proposed!==true) fail(`Unverified commercial or identity data on ${id}`);
    const levels=arr(u.levels,'Unit levels').map(v=>floor(v,'Unit level'));
    if(levels.length!==t.plans.length||new Set(levels).size!==levels.length||!levels.includes(floor(u.floor,'Primary floor'))) fail(`Invalid levels for ${id}`);
    if(t.plans.some(p=>p.floor!==null&&!levels.includes(p.floor))) fail(`Unit levels do not match ${typeId}`);
    for(const level of levels) { const key=JSON.stringify([level,typeId]); if(positions.has(key)) fail(`Duplicate layout position ${key}`); positions.add(key); }
    if(!near(num(u.net_m2,'Unit net'),t.net)||!near(num(u.total_m2,'Unit total'),t.total)||u.rooms!==t.rooms) fail(`Inventory does not match layout ${id}`);
    if(typeof u.floor_assignment_inferred!=='boolean') fail(`Missing floor verification flag ${id}`);
    units.push({id,typeId,levels,rooms:t.rooms,net:t.net,total:t.total,inferred:u.floor_assignment_inferred,sourcePage:sourcePage(u.source_page,'Unit source page')});
  }
  const seenFloors=new Set();
  const audits=arr(doc.floor_templates,'Floor templates').map(raw=>{
    const f=obj(raw,'Floor template'), level=floor(f.floor,'Template floor');
    if(seenFloors.has(level)) fail(`Duplicate floor template ${level}`);
    seenFloors.add(level);
    assets.add(asset(f.image,'Floor image')); assets.add(asset(f.key_image,'Floor key image'));
    const reported=num(f.reported_floor_area_m2,'Reported floor area'), sum=num(f.sum_unit_total_m2,'Apartment total area');
    const occupying=units.filter(u=>u.levels.includes(level));
    const computed=round(occupying.reduce((s,u)=>{
      const layout=layouts.get(u.typeId);
      const p=layout.plans.find(p=>p.floor===level) || (layout.plans.length===1 && layout.plans[0].floor===null ? layout.plans[0] : null);
      if(!p) fail(`Missing level plan for ${u.id} on floor ${level}`);
      return s+p.total;
    },0));
    if(!near(computed,sum)) fail(`Apartment totals do not reconcile with inventory on floor ${level}`);
    const diff=round(reported-sum);
    if(typeof f.floor_less_sum_unit_total_m2!=='number'||!near(diff,f.floor_less_sum_unit_total_m2)) fail(`Area audit mismatch on floor ${level}`);
    return {floor:level,reported,sum,difference:diff,sourcePage:sourcePage(f.source_page,'Floor source page')};
  });
  const plans=arr(doc.payment_plans,'Payment plans').map(raw=>{
    const p=obj(raw,'Payment plan');
    const milestones=arr(p.milestones,'Milestones').map(rawMilestone=>{
      const m=obj(rawMilestone,'Milestone');
      if(typeof m.percent!=='number'||!Number.isFinite(m.percent)||m.percent<=0||m.percent>100) fail('Invalid payment percentage');
      return {label:str(m.label,'Milestone label'),percent:m.percent};
    });
    if(Math.abs(milestones.reduce((s,m)=>s+m.percent,0)-100)>1e-8) fail('Payment percentages must total 100');
    return {name:str(p.name,'Plan name'),milestones,sourcePage:sourcePage(p.source_page,'Payment source page')};
  });
  return {name,source,units,layoutCount:layouts.size,levelCount:new Set(units.flatMap(u=>u.levels)).size,duplexCount:units.filter(u=>u.levels.length>1).length,inferredCount:units.filter(u=>u.inferred).length,assets:[...assets].sort(),audits,plans,assumptions:arr(doc.assumptions,'Assumptions').map(v=>str(v,'Assumption')),publication:'blocked'};
}
