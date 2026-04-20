import { useState, useMemo } from "react";
import { useApp } from "../App";
import { Modal, fmt, BadgeType } from "./Shared";

var SK = "orpi_data_recherches_v1";
var TYPES_BIEN = ["Appartement","Maison","Terrain","Commerce","Investissement"];
var STATUTS_RECH = [
  { id:"active",   label:"Active",   color:"#059669", bg:"#F0FDF4" },
  { id:"standby",  label:"Stand-by", color:"#D97706", bg:"#FFFBEB" },
  { id:"acquise",  label:"Acquise",  color:"#7C3AED", bg:"#F5F3FF" },
  { id:"perdue",   label:"Perdue",   color:"#DC2626", bg:"#FEF2F2" },
];
var INIT_RECHERCHES = [
  { id:"rech-1", nom:"Marc Dubois", telephone:"06 44 55 66 77", email:"m.dubois@email.fr", typeBien:"Appartement", secteurs:["Amiens Centre","Henriville"], budgetMin:260000, budgetMax:320000, surfaceMin:60, surfaceMax:90, nbPieces:3, etage:"", dpe:[], notes:"T3, cuisine ouverte, lumineux", statut:"active", agentId:"agent-1", agenceId:"agence-1", dateCreation:"2026-04-12" },
  { id:"rech-2", nom:"Isabelle Fontaine", telephone:"07 33 44 55 66", email:"", typeBien:"Maison", secteurs:["Longueau","Rivery","Camon"], budgetMin:240000, budgetMax:290000, surfaceMin:80, surfaceMax:130, nbPieces:4, etage:"", dpe:["A","B","C"], notes:"Jardin obligatoire, garage apprécié", statut:"active", agentId:"agent-2", agenceId:"agence-1", dateCreation:"2026-04-10" },
  { id:"rech-3", nom:"Thomas Leroy", telephone:"07 11 22 33 44", email:"t.leroy@gmail.com", typeBien:"Appartement", secteurs:["Henriville","Saint-Leu","Centre-Ville"], budgetMin:340000, budgetMax:420000, surfaceMin:80, surfaceMax:110, nbPieces:4, etage:"", dpe:[], notes:"T4, balcon ou terrasse", statut:"active", agentId:"agent-3", agenceId:"agence-1", dateCreation:"2026-04-08" },
];

function scoreMatch(recherche, mandat) {
  var score = 0;
  var raisons = [];
  // Budget
  if (mandat.prix >= recherche.budgetMin * 0.9 && mandat.prix <= recherche.budgetMax * 1.1) {
    score += 40;
    raisons.push("✅ Budget compatible ("+mandat.prix.toLocaleString("fr-FR")+"€)");
  } else if (mandat.prix <= recherche.budgetMax * 1.2) {
    score += 15;
    raisons.push("⚠️ Budget légèrement dépassé");
  } else { return null; }
  // Secteur
  var adresseLow = (mandat.adresse||"").toLowerCase();
  var sectMatch = recherche.secteurs.some(function(s){ return adresseLow.includes(s.toLowerCase()) || adresseLow.includes("amiens"); });
  if (sectMatch) { score += 30; raisons.push("✅ Secteur compatible"); }
  // Surface
  if (mandat.surface && recherche.surfaceMin) {
    if (mandat.surface >= recherche.surfaceMin * 0.9 && mandat.surface <= recherche.surfaceMax * 1.1) {
      score += 20; raisons.push("✅ Surface compatible ("+mandat.surface+"m²)");
    }
  } else { score += 10; }
  // Type exclusif = bonus
  if (mandat.typeMandat === "exclusif") { score += 10; raisons.push("⭐ Mandat exclusif"); }
  return score >= 40 ? { score:Math.min(score,100), raisons } : null;
}

export default function Recherches() {
  var ctx = useApp();
  var isManager = ctx.currentUser.role === "manager";
  var agenceId = ctx.currentUser.agenceId;
  var agents = ctx.users.filter(function(u){ return u.role==="agent" && u.actif && u.agenceId===agenceId; });
  var mandats = ctx.mandats.filter(function(m){ return m.agenceId===agenceId && m.statut==="mandat"; });

  // Recherches stockées dans le contexte partagé (Supabase si configuré)
  var recherches = ctx.recherches || [];
  function setRecherches(updater) {
    ctx.setRecherches(updater);
  }

  var myRech = isManager
    ? recherches.filter(function(r){ return r.agenceId===agenceId; })
    : recherches.filter(function(r){ return r.agentId===ctx.currentUser.id; });

  var [showForm,    setShowForm]    = useState(false);
  var [showDetail,  setShowDetail]  = useState(null);
  var [filterStatut,setFilterStatut]= useState("active");
  var [tab,         setTab]         = useState("recherches"); // recherches | matching

  var filtered = myRech.filter(function(r){ return !filterStatut || r.statut===filterStatut; });

  // Global matching : all active searches vs all active mandates
  var allMatches = useMemo(function() {
    var result = [];
    myRech.filter(function(r){return r.statut==="active";}).forEach(function(r) {
      mandats.forEach(function(m) {
        var match = scoreMatch(r, m);
        if (match) {
          var agent = agents.find(function(a){return a.id===r.agentId;});
          result.push({ recherche:r, mandat:m, score:match.score, raisons:match.raisons, agent:agent });
        }
      });
    });
    return result.sort(function(a,b){return b.score-a.score;});
  }, [myRech, mandats]);

  // Envoyer notification messagerie sur un match
  function notifierMatch(match) {
    var agentRecherche = agents.find(function(a){ return a.id===match.recherche.agentId; });
    var agentMandat    = agents.find(function(a){ return a.id===match.mandat.agentId; });
    var msg = "🎯 Rapprochement détecté — Score "+match.score+"% \n" +
      "Client : "+match.recherche.nom+" (budget "+match.recherche.budgetMin.toLocaleString("fr-FR")+"–"+match.recherche.budgetMax.toLocaleString("fr-FR")+"€)\n" +
      "Mandat : "+match.mandat.ref+" — "+match.mandat.adresse+" — "+match.mandat.prix.toLocaleString("fr-FR")+"€\n" +
      (agentRecherche ? "Agent client : "+agentRecherche.nom : "") +
      (agentMandat ? " · Agent mandat : "+agentMandat.nom : "");
    var SK_MSG = "orpi_data_messages_v1";
    try {
      var msgs = JSON.parse(localStorage.getItem(SK_MSG)||"[]");
      msgs.push({
        id: "msg-match-"+Date.now(),
        channelId: "equipe",
        senderId: "system",
        senderNom: "Système",
        senderAvatar: "🎯",
        content: msg,
        ts: new Date().toISOString(),
        type: "system",
        read: [],
      });
      localStorage.setItem(SK_MSG, JSON.stringify(msgs));
      alert("✅ Notification envoyée dans la messagerie Équipe !");
    } catch(e) {}
  }

  function deleteRech(id) {
    if (!window.confirm("Supprimer cette recherche ?")) return;
    setRecherches(function(prev){return prev.filter(function(r){return r.id!==id;});});
    setShowDetail(null);
  }

  return (
    <div>
      {/* Stats */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:14}}>
        {STATUTS_RECH.map(function(s) {
          var count = myRech.filter(function(r){return r.statut===s.id;}).length;
          return (
            <div key={s.id} onClick={function(){setFilterStatut(filterStatut===s.id?"":s.id);}} style={{background:s.bg,border:"1px solid "+s.color+"44",borderRadius:10,padding:"10px 14px",cursor:"pointer",outline:filterStatut===s.id?"3px solid "+s.color:"none"}}>
              <div style={{fontWeight:900,fontSize:20,color:s.color,lineHeight:1}}>{count}</div>
              <div style={{fontSize:11,color:s.color,fontWeight:600,marginTop:3}}>{s.label}</div>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div style={{display:"flex",gap:4,background:"var(--g100)",borderRadius:10,padding:4,marginBottom:14}}>
        {[["recherches","🔍 Recherches ("+myRech.length+")"],["matching","🎯 Rapprochements ("+allMatches.length+")"]].map(function(pair) {
          return (
            <button key={pair[0]} onClick={function(){setTab(pair[0]);}} style={{flex:1,padding:"10px",borderRadius:8,border:"none",background:tab===pair[0]?"#fff":"transparent",color:tab===pair[0]?"var(--navy)":"var(--g400)",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:"var(--font)",boxShadow:tab===pair[0]?"0 1px 4px rgba(0,0,0,0.08)":"none"}}>
              {pair[1]}
            </button>
          );
        })}
      </div>

      {tab==="recherches" && (
        <div>
          <div style={{display:"flex",gap:8,marginBottom:12,alignItems:"center"}}>
            <select className="form-select" style={{width:"auto"}} value={filterStatut} onChange={function(e){setFilterStatut(e.target.value);}}>
              <option value="">{"Tous statuts"}</option>
              {STATUTS_RECH.map(function(s){return <option key={s.id} value={s.id}>{s.label}</option>;})}
            </select>
            <span style={{fontSize:13,color:"var(--g400)"}}>{filtered.length+" recherche(s)"}</span>
            <div style={{flex:1}}></div>
            <button className="btn btn-primary btn-sm" onClick={function(){setShowForm(true);}}>{"+ Nouvelle recherche"}</button>
          </div>
          {filtered.map(function(r) {
            var statutM = STATUTS_RECH.find(function(s){return s.id===r.statut;}) || STATUTS_RECH[0];
            var agent   = agents.find(function(a){return a.id===r.agentId;});
            var myMatches = mandats.map(function(m){ var match=scoreMatch(r,m); return match?{m,match}:null; }).filter(Boolean).length;
            return (
              <div key={r.id} className="m-card" style={{borderLeft:"4px solid "+statutM.color,marginBottom:10}}>
                <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:8}}>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:4}}>
                      <span style={{fontWeight:800,color:"var(--navy)",fontSize:14}}>{r.nom}</span>
                      <span style={{background:statutM.bg,color:statutM.color,padding:"2px 8px",borderRadius:20,fontSize:11,fontWeight:700}}>{statutM.label}</span>
                      <span style={{background:"var(--g100)",color:"var(--g500)",padding:"2px 8px",borderRadius:20,fontSize:11,fontWeight:700}}>{r.typeBien}</span>
                      {myMatches>0 && <span style={{background:"#F5F3FF",color:"#7C3AED",padding:"2px 8px",borderRadius:20,fontSize:11,fontWeight:800}}>{"🎯 "+myMatches+" corresp."}</span>}
                    </div>
                    <div style={{fontSize:12,color:"var(--g500)"}}>
                      {r.budgetMin.toLocaleString("fr-FR")+"€ — "+r.budgetMax.toLocaleString("fr-FR")+"€"}
                      {r.surfaceMin?" · "+r.surfaceMin+"–"+r.surfaceMax+"m² · "+r.nbPieces+"P":""}
                      {agent?" · "+agent.nom:""}
                    </div>
                    {r.secteurs.length>0 && <div style={{fontSize:11,color:"var(--g400)",marginTop:2}}>{"📍 "+r.secteurs.join(", ")}</div>}
                    {(function(){var ag=agents.find(function(a){return a.id===r.agentId;});return ag?<div style={{fontSize:11,marginTop:2,display:"flex",alignItems:"center",gap:5}}><div style={{width:18,height:18,borderRadius:9,background:"#E63946",display:"inline-flex",alignItems:"center",justifyContent:"center",color:"#fff",fontWeight:800,fontSize:8}}>{ag.avatar}</div><span style={{color:"var(--navy)",fontWeight:700}}>{"Propriétaire : "+ag.nom}</span></div>:null;})()}
                    {r.notes && <div style={{fontSize:11,color:"var(--g700)",fontStyle:"italic",marginTop:3}}>{"\""+r.notes+"\""}</div>}
                  </div>
                  <button className="btn btn-secondary btn-sm" onClick={function(){setShowDetail(r);}}>{"Voir →"}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab==="matching" && (
        <div>
          {allMatches.length===0 ? (
            <div style={{textAlign:"center",padding:"40px",color:"var(--g400)"}}>
              <div style={{fontSize:36,marginBottom:10}}>{"🎯"}</div>
              <div style={{fontWeight:700,fontSize:14,color:"var(--navy)"}}>{"Aucune correspondance détectée"}</div>
              <div style={{fontSize:12,marginTop:6}}>{"Ajoutez des recherches acheteurs et des mandats actifs pour voir les rapprochements."}</div>
            </div>
          ) : (
            <div>
              <div className="alert alert-info" style={{marginBottom:14}}>{"🎯 "+allMatches.length+" correspondance(s) détectée(s) entre vos recherches actives et vos mandats actifs."}</div>
              {allMatches.map(function(match, i) {
                var r = match.recherche;
                var m = match.mandat;
                var scoreColor = match.score>=80?"#059669":match.score>=60?"#D97706":"#6B7280";
                return (
                  <div key={r.id+"-"+m.id} className="m-card" style={{borderLeft:"4px solid "+scoreColor,marginBottom:10}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
                      <div>
                        <div style={{fontWeight:800,color:"var(--navy)",fontSize:13,marginBottom:4}}>
                          {r.nom+" → "+m.ref+" "+m.adresse}
                        </div>
                        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                          <BadgeType type={m.typeMandat}/>
                          <span style={{fontSize:11,color:"var(--g400)"}}>{fmt(m.commission)+" comm."}</span>
                          {match.agent && <span style={{fontSize:11,color:"var(--g500)"}}>{"→ "+match.agent.nom}</span>}
                        </div>
                      </div>
                      <div style={{textAlign:"center",flexShrink:0,marginLeft:12}}>
                        <div style={{fontWeight:900,fontSize:22,color:scoreColor,lineHeight:1}}>{match.score+"%"}</div>
                        <div style={{fontSize:10,color:"var(--g400)"}}>{"Score"}</div>
                      </div>
                    </div>
                    <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                      {match.raisons.map(function(ra, ri) {
                        return <span key={ri} style={{fontSize:11,background:"var(--g50)",border:"1px solid var(--g200)",borderRadius:7,padding:"2px 8px",color:"var(--g700)"}}>{ra}</span>;
                      })}
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginTop:10}}>
                      <div style={{background:"var(--g50)",borderRadius:9,padding:"8px 10px"}}>
                        <div style={{fontSize:10,color:"var(--g400)",marginBottom:2}}>{"Recherche"}</div>
                        <div style={{fontWeight:700,fontSize:12,color:"var(--navy)"}}>{r.nom+" · "+r.budgetMin.toLocaleString("fr-FR")+"–"+r.budgetMax.toLocaleString("fr-FR")+"€"}</div>
                        <div style={{fontSize:11,color:"var(--g500)"}}>{r.typeBien+" · "+r.secteurs.slice(0,2).join(", ")}</div>
                      </div>
                      <div style={{background:"var(--g50)",borderRadius:9,padding:"8px 10px"}}>
                        <div style={{fontSize:10,color:"var(--g400)",marginBottom:2}}>{"Mandat"}</div>
                        <div style={{fontWeight:700,fontSize:12,color:"var(--navy)"}}>{m.ref+" · "+m.prix.toLocaleString("fr-FR")+"€"}</div>
                        <div style={{fontSize:11,color:"var(--g500)"}}>{m.adresse.split(",")[0]}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {showForm && <RechercheForm agents={agents} agenceId={agenceId} isManager={isManager} currentUser={ctx.currentUser} onSave={function(form){ setRecherches(function(prev){return [...prev,{...form,id:"rech-"+Date.now(),dateCreation:new Date().toISOString().slice(0,10)}];}); setShowForm(false); }} onCancel={function(){setShowForm(false);}}/>}
      {showDetail && <RechercheDetail rech={showDetail} mandats={mandats} agents={agents} isManager={isManager} notifierMatch={notifierMatch} onUpdate={function(patch){ setRecherches(function(prev){return prev.map(function(r){return r.id===showDetail.id?{...r,...patch}:r;});}); setShowDetail(function(prev){return{...prev,...patch};}); }} onDelete={function(){deleteRech(showDetail.id);}} onClose={function(){setShowDetail(null);}}/>}
    </div>
  );
}

// ─── FORM ──────────────────────────────────────────────────────────────────────
function RechercheForm({ agents, agenceId, isManager, currentUser, onSave, onCancel }) {
  var [f, setF] = useState({ nom:"", telephone:"", email:"", typeBien:"Appartement", secteurs:"", budgetMin:"", budgetMax:"", surfaceMin:"", surfaceMax:"", nbPieces:"", notes:"", statut:"active", agentId:currentUser.id, agenceId:agenceId });
  function set(k,v){setF(function(p){return{...p,[k]:v};});}
  return (
    <Modal title={"🔍 Nouvelle recherche acheteur"} onClose={onCancel}
      footer={<div style={{display:"flex",gap:8,width:"100%"}}><button className="btn btn-secondary" onClick={onCancel}>{"Annuler"}</button><button className="btn btn-primary" style={{flex:1}} onClick={function(){if(f.nom.trim()) onSave({...f, secteurs:f.secteurs.split(",").map(function(s){return s.trim();}).filter(Boolean), budgetMin:Number(f.budgetMin||0), budgetMax:Number(f.budgetMax||0), surfaceMin:Number(f.surfaceMin||0), surfaceMax:Number(f.surfaceMax||0), nbPieces:Number(f.nbPieces||0)});}}>{"Enregistrer"}</button></div>}>
      <div className="form-grid">
        <div className="form-group form-full"><label className="form-label">{"Nom acheteur *"}</label><input className="form-input" value={f.nom} onChange={function(e){set("nom",e.target.value);}}/></div>
        <div className="form-group"><label className="form-label">{"Téléphone"}</label><input className="form-input" value={f.telephone} onChange={function(e){set("telephone",e.target.value);}}/></div>
        <div className="form-group"><label className="form-label">{"Type de bien"}</label><select className="form-select" value={f.typeBien} onChange={function(e){set("typeBien",e.target.value);}}>{TYPES_BIEN.map(function(t){return <option key={t} value={t}>{t}</option>;})}</select></div>
        <div className="form-group form-full"><label className="form-label">{"Secteurs souhaités (séparés par des virgules)"}</label><input className="form-input" value={f.secteurs} onChange={function(e){set("secteurs",e.target.value);}} placeholder="Ex: Amiens Centre, Henriville, Longueau"/></div>
        <div className="form-group"><label className="form-label">{"Budget min (€)"}</label><input className="form-input" type="number" value={f.budgetMin} onChange={function(e){set("budgetMin",e.target.value);}}/></div>
        <div className="form-group"><label className="form-label">{"Budget max (€)"}</label><input className="form-input" type="number" value={f.budgetMax} onChange={function(e){set("budgetMax",e.target.value);}}/></div>
        <div className="form-group"><label className="form-label">{"Surface min (m²)"}</label><input className="form-input" type="number" value={f.surfaceMin} onChange={function(e){set("surfaceMin",e.target.value);}}/></div>
        <div className="form-group"><label className="form-label">{"Nb pièces min"}</label><input className="form-input" type="number" value={f.nbPieces} onChange={function(e){set("nbPieces",e.target.value);}}/></div>
        {isManager && <div className="form-group"><label className="form-label">{"Agent"}</label><select className="form-select" value={f.agentId} onChange={function(e){set("agentId",e.target.value);}}><option value="">{"— Choisir —"}</option>{agents.map(function(a){return <option key={a.id} value={a.id}>{a.nom}</option>;})}</select></div>}
        <div className="form-group form-full"><label className="form-label">{"Notes / Critères complémentaires"}</label><textarea className="form-input" rows={3} value={f.notes} onChange={function(e){set("notes",e.target.value);}} style={{resize:"vertical",fontFamily:"var(--font)"}} placeholder="Ex: Garage obligatoire, RDC refusé, lumineux..."></textarea></div>
      </div>
    </Modal>
  );
}

// ─── DETAIL ────────────────────────────────────────────────────────────────────
function RechercheDetail({ rech, mandats, agents, isManager, notifierMatch, onUpdate, onDelete, onClose }) {
  var matches = mandats.map(function(m){ var match=scoreMatch(rech,m); return match?{m,match}:null; }).filter(Boolean).sort(function(a,b){return b.match.score-a.match.score;});
  var statutM = STATUTS_RECH.find(function(s){return s.id===rech.statut;}) || STATUTS_RECH[0];
  return (
    <Modal title={"🔍 "+rech.nom} onClose={onClose} wide
      footer={<div style={{display:"flex",gap:8,width:"100%"}}><button className="btn btn-sm" style={{background:"#FEF2F2",color:"var(--red)",border:"none"}} onClick={onDelete}>{"🗑 Supprimer"}</button><div style={{flex:1}}></div><button className="btn btn-secondary" onClick={onClose}>{"Fermer"}</button></div>}>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
        <div style={{background:"var(--g50)",borderRadius:10,padding:"12px 14px"}}>
          <div style={{fontWeight:700,color:"var(--navy)",fontSize:13,marginBottom:8}}>{"📋 Critères"}</div>
          {[["Type",rech.typeBien],["Budget",rech.budgetMin.toLocaleString("fr-FR")+"€ — "+rech.budgetMax.toLocaleString("fr-FR")+"€"],["Surface",rech.surfaceMin&&rech.surfaceMax?rech.surfaceMin+"–"+rech.surfaceMax+"m²":"Non précisée"],["Pièces",rech.nbPieces||"Non précisé"],["Secteurs",(rech.secteurs||[]).join(", ")||"—"],["Notes",rech.notes||"—"]].map(function(pair) {
            return <div key={pair[0]} style={{fontSize:12,marginBottom:5}}><span style={{fontWeight:600,color:"var(--g500)"}}>{pair[0]+" : "}</span><span style={{color:"var(--navy)",fontWeight:700}}>{pair[1]}</span></div>;
          })}
        </div>
        <div>
          <div style={{fontWeight:700,color:"var(--navy)",fontSize:13,marginBottom:8}}>{"📊 Statut"}</div>
          <div className="form-group">
            <label className="form-label">{"Statut recherche"}</label>
            <select className="form-select" value={rech.statut} onChange={function(e){onUpdate({statut:e.target.value});}}>
              {STATUTS_RECH.map(function(s){return <option key={s.id} value={s.id}>{s.label}</option>;})}
            </select>
          </div>
          {isManager && (
            <div className="form-group">
              <label className="form-label">{"Agent"}</label>
              <select className="form-select" value={rech.agentId||""} onChange={function(e){onUpdate({agentId:e.target.value||null});}}>
                <option value="">{"— Choisir —"}</option>
                {agents.map(function(a){return <option key={a.id} value={a.id}>{a.nom}</option>;})}
              </select>
            </div>
          )}
        </div>
      </div>
      <div>
        <div style={{fontWeight:700,color:"var(--navy)",fontSize:13,marginBottom:8}}>{"🎯 Mandats correspondants ("+matches.length+")"}</div>
        {matches.length===0 && <div style={{fontSize:12,color:"var(--g400)",fontStyle:"italic"}}>{"Aucun mandat actif ne correspond à ces critères."}</div>}
        {matches.map(function(item) {
          var m = item.m;
          var scoreColor = item.match.score>=80?"#059669":item.match.score>=60?"#D97706":"#6B7280";
          return (
            <div key={m.id} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 12px",background:"var(--g50)",borderRadius:10,marginBottom:8,border:"1px solid var(--g200)"}}>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,color:"var(--navy)",fontSize:13,marginBottom:3}}>{m.ref+" — "+m.adresse}</div>
                <div style={{fontSize:11,color:"var(--g500)"}}>{m.prix.toLocaleString("fr-FR")+"€ · "+(m.typeMandat==="exclusif"?"⭐ Exclusif":"Simple")+" · "+fmt(m.commission)}</div>
                <div style={{display:"flex",gap:4,flexWrap:"wrap",marginTop:4}}>{item.match.raisons.map(function(ra,i){return <span key={i} style={{fontSize:10,background:"#fff",border:"1px solid var(--g200)",borderRadius:5,padding:"1px 6px"}}>{ra}</span>;})}</div>
              </div>
              <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:6,flexShrink:0}}>
                <div style={{fontWeight:900,fontSize:20,color:scoreColor,lineHeight:1}}>{item.match.score+"%"}</div>
                <div style={{fontSize:10,color:"var(--g400)"}}>{"Match"}</div>
                <button onClick={function(){notifierMatch({recherche:rech,mandat:m,score:item.match.score});}} style={{background:"var(--navy)",border:"none",color:"#fff",borderRadius:7,padding:"4px 8px",fontSize:10,fontWeight:700,cursor:"pointer"}}>{"📨 Notifier"}</button>
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
