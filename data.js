// Public government ArcGIS REST layers. No API keys, proprietary sales data or mock inputs.
const state = 'https://spatial-gis.information.qld.gov.au/arcgis/rest/services/PlanningCadastre/QSCF_LandParcelPropertyFramework';
const council = 'https://services2.arcgis.com/dEKgZETqwmDAh1rP/ArcGIS/rest/services';
export const sources = {
  addresses: {name:'Property addresses',owner:'State of Queensland',url:'https://www.data.qld.gov.au/dataset/property-address-queensland-text-data-package',layer:state+'/MapServer/0'},
  parcel: {name:'Queensland Spatial Cadastral Fabric',owner:'State of Queensland',url:'https://www.data.qld.gov.au/dataset/cadastral-data-queensland-series',layer:state+'/FeatureServer/120'},
  zoning:{name:'City Plan 2014 — Zoning',owner:'Brisbane City Council',url:'https://www.data.qld.gov.au/dataset/cp14-zoning-overlay',layer:council+'/Zoning_opendata/FeatureServer/0',fields:'ZONE_CODE,ZONE_PREC_DESC',icon:'▥',label:'Planning zones'},
  flood:{name:'Flood awareness — Flood risk overall',owner:'Brisbane City Council',url:'https://www.data.qld.gov.au/dataset/flood-awareness-flood-risk-overall',layer:council+'/Flood_Awareness_Flood_Risk_Overall/FeatureServer/0',fields:'FLOOD_RISK,FLOOD_TYPE',icon:'≈',label:'Flood awareness'},
  bushfire:{name:'City Plan 2014 — Bushfire overlay',owner:'Brisbane City Council',url:'https://www.data.qld.gov.au/dataset/cp14-bushfire-overlay',layer:council+'/Bushfire_overlay/FeatureServer/0',fields:'CAT_DESC',icon:'♧',label:'Bushfire overlay'}
};
const abbreviations = {ST:'STREET',RD:'ROAD',AVE:'AVENUE',AV:'AVENUE',CT:'COURT',DR:'DRIVE',PL:'PLACE',TCE:'TERRACE',CRES:'CRESCENT',CR:'CRESCENT',PDE:'PARADE',BLVD:'BOULEVARD',HWY:'HIGHWAY',CL:'CLOSE',LN:'LANE'};
export function addressWhere(input) {
  let tokens = String(input).toUpperCase().replace(/[,.]/g,' ').replace(/\s+/g,' ').trim().split(' ').filter(t=>!['QLD','QUEENSLAND','AUSTRALIA'].includes(t));
  if(tokens.length>2 && /^\d{4}$/.test(tokens.at(-1)))tokens.pop();
  tokens=tokens.filter(Boolean).map((t,i)=>i>1?(abbreviations[t]||t):t);
  if(tokens.join(' ').length<5 || tokens.some(t=>!/^[A-Z0-9'’/\-]+$/.test(t)))throw new Error('Enter a street number and street name or a more specific address.');
  const pattern=tokens.map(t=>t.replaceAll('’',"'").replaceAll("'","''")).join('% ');
  return `UPPER(address) LIKE '${/^\d/.test(tokens[0])?'':'%'}${pattern}%'`;
}
export async function query(layer,params,signal){
  const form=new URLSearchParams({f:'json',...params});const endpoint=layer+'/query';
  const timeout=AbortSignal.timeout(18000),effective=signal?AbortSignal.any([signal,timeout]):timeout;
  const res=await fetch(form.toString().length>1600?endpoint:endpoint+'?'+form,{signal:effective,...(form.toString().length>1600?{method:'POST',body:form}:{})});
  if(!res.ok)throw new Error('Government service returned HTTP '+res.status+'.');
  const data=await res.json();if(data.error)throw new Error(data.error.message||'Government service rejected query.');if(!Array.isArray(data.features))throw new Error('Unexpected response from government service.');
  return data;
}
export async function searchAddress(text,signal){
  return (await query(sources.addresses.layer,{where:addressWhere(text),outFields:'address,lotplan,locality,local_authority',returnGeometry:'true',outSR:'4326',resultRecordCount:'15'},signal)).features.filter(f=>f.attributes?.address&&f.geometry&&Number.isFinite(f.geometry.x)&&Number.isFinite(f.geometry.y));
}
export function isBrisbane(address){return String(address?.attributes?.local_authority||'').trim().toLowerCase()==='brisbane city';}
export function spatialParams(rings,fields){return {where:'1=1',geometry:JSON.stringify({rings,spatialReference:{wkid:4326}}),geometryType:'esriGeometryPolygon',inSR:'4326',spatialRel:'esriSpatialRelIntersects',outFields:fields,returnGeometry:'false',resultRecordCount:'100'};}
export function uniqueRows(rows,keys){let seen=new Set();return rows.filter(row=>{const key=keys.map(k=>String(row[k]??'')).join('|');if(seen.has(key))return false;seen.add(key);return true;});}
export async function propertyReport(address,signal){
  const out={address,parcels:[],parcelError:null,check:{},mode:'live',retrieved:new Date().toISOString()};
  const lot=address.attributes.lotplan;
  if(!lot||!/^[A-Za-z0-9]+$/.test(lot))out.parcelError='No usable lot/plan was supplied for this address.';
  else try{const response=await query(sources.parcel.layer,{where:`lotplan='${lot}'`,outFields:'lotplan,statedarea,statedareaunit,tenure,lga,locality',returnGeometry:'true',outSR:'4326',resultRecordCount:'20'},signal);out.parcels=response.features;if(response.exceededTransferLimit)out.parcelError='The parcel response was truncated; overlay checks were not run.';else if(!out.parcels.length)out.parcelError='No cadastral lot match returned.';}catch(e){out.parcelError=e.message||'Parcel service unavailable.';}
  const rings=out.parcels.flatMap(p=>p.geometry?.rings||[]);
  await Promise.all(['zoning','flood','bushfire'].map(async key=>{
    if(!isBrisbane(address)){out.check[key]={status:'outside',rows:[]};return;}
    if(!rings.length||out.parcelError){out.check[key]={status:'unavailable',rows:[],error:'A complete cadastral polygon is required.'};return;}
    try{const source=sources[key];const response=await query(source.layer,spatialParams(rings,source.fields),signal);out.check[key]={status:response.exceededTransferLimit?'partial':'ok',rows:uniqueRows(response.features.map(f=>f.attributes),source.fields.split(','))};}catch(e){out.check[key]={status:'unavailable',rows:[],error:e.message||'Service unavailable.'};}
  }));
  return out;
}
// Actual API responses inspected on 20 December 2026 (Australia/Brisbane), public Brisbane City Hall example.
// Kept as a labelled recorded example; live searches never substitute this data for another property.
export const example={mode:'snapshot',retrieved:'2026-12-20',address:{attributes:{address:'64 Adelaide Street Brisbane City QLD',lotplan:'101SP102966',locality:'Brisbane City',local_authority:'Brisbane City'},geometry:{x:153.02350830449015,y:-27.468960704022034}},parcels:[{attributes:{lotplan:'101SP102966',statedarea:8455,statedareaunit:'Square Meter',tenure:'Freehold',lga:'Brisbane City',locality:'Brisbane City'},geometry:{rings:[[[153.0228475560001,-27.468957109227158],[153.02359535500011,-27.468376463227163],[153.02416736500004,-27.468965000227154],[153.02342131600005,-27.46954515422712],[153.0228475560001,-27.468957109227158]]]}}],parcelError:null,check:{zoning:{status:'ok',rows:[{ZONE_CODE:'SR',ZONE_PREC_DESC:'SR3 - Sport and recreation (Metropolitan)'},{ZONE_CODE:'PC',ZONE_PREC_DESC:'PC1 - Principal centre (City centre)'}]},flood:{status:'ok',rows:[{FLOOD_RISK:'Very Low',FLOOD_TYPE:'Creek River Storm Tide'}]},bushfire:{status:'ok',rows:[]}}};
