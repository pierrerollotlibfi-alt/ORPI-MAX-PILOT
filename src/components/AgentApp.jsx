import { useState } from "react";
import { useApp } from "../App";
import ProspectionMap from "./ProspectionMap";
import Messagerie from "./Messagerie";
import Leads from "./Leads";
import Recherches from "./Recherches";
import {
  AppShell, KpiCard, MandatForm, BadgeStatut, BadgeType,
  fmt, fmtDate, diffDays, todayStr,
} from "./Shared";
import { notifNouveauMandat, notifBaissePrix, demanderPermission as askPerm, permissionActuelle } from "../notifications";

export default function AgentApp() {
  var ctx = useApp();
  var { currentUser, mandats, setMandats, locations, gestion, objectifs, tasks, setTasks, addJournal } = ctx;

  var [tab, setTab] = useState("mandats");
  var [showMandatForm, setShowMandatForm] = useState(false);
  var [editingMandat,  setEditingMandat]  = useState(null);

  var agenceId   = currentUser.agenceId;
  var agenceMandats = mandats.filter(function(m){return m.agenceId===agenceId;});
  var myMandats     = mandats.filter(function(m){return m.agentId===currentUser.id;});
  var myLocs     = locations.filter(function(l){return l.agentId===currentUser.id;});
  var myGestion  = gestion.filter(function(g){return g.agentId===currentUser.id && g.actif;});
  var myTasks    = tasks.filter(function(t){return (t.agentId===currentUser.id||!t.agentId) && t.agenceId===agenceId && t.statut!=="terminee";});
  var nbTasks    = myTasks.length;

  // Stats
  var active    = myMandats.filter(function(m){return m.statut==="mandat";});
  var compromis = myMandats.filter(function(m){return m.statut==="compromis";});
  var vendus    = myMandats.filter(function(m){return m.statut==="vendu";});
  var _nowA = new Date(); var _yA = _nowA.getFullYear(); var _mA = _nowA.getMonth();
  var offresMois = myMandats.filter(function(m){ if(!m.dateCompromis)return false; var d=new Date(m.dateCompromis); return d.getFullYear()===_yA&&d.getMonth()===_mA; });
  var caStock   = active.reduce(function(s,m){return s+m.commission;},0);
  var caSigne   = compromis.reduce(function(s,m){return s+m.commission;},0);
  var caEnc     = compromis.filter(function(m){return m.clausesSuspensivesLevees;}).reduce(function(s,m){return s+m.commission;},0);
  var caReal    = vendus.reduce(function(s,m){return s+m.commission;},0);
  var caLoc     = myLocs.filter(function(l){return l.locataireTrouve;}).reduce(function(s,l){return s+l.commission;},0);
  var caGest    = myGestion.reduce(function(s,g){return s+g.commissionMensuelle;},0);
  var obj       = objectifs.find(function(o){return o.agentId===currentUser.id && o.annee===new Date().getFullYear();});
  var progress  = obj && obj.montantHT>0 ? Math.min(100, Math.round(caReal/obj.montantHT*100)) : 0;

  function saveMandat(form) {
    var newId = editingMandat ? editingMandat.id : "m-"+Date.now();
    if (editingMandat && editingMandat.agentId && editingMandat.agentId !== currentUser.id) {
      alert("⛔ Vous ne pouvez pas modifier les mandats d'un autre agent.");
      setShowMandatForm(false); setEditingMandat(null); return;
    }
    var isNew = !editingMandat;
    var data = {...form, agentId:currentUser.id, agenceId:agenceId, id:newId};
    setMandats(function(prev){ var ex=prev.find(function(m){return m.id===data.id;}); return ex?prev.map(function(m){return m.id===data.id?data:m;}):[...prev,data]; });
    if (addJournal) addJournal({ type: isNew?"creation":"modification", description: (isNew?"Nouveau mandat créé : ":"Mandat modifié : ")+data.ref+" — "+data.adresse, cible:"mandat", cibleId:data.id });
    if (isNew) { notifNouveauMandat(data, currentUser.nom); }
    else if (editingMandat && editingMandat.prix && data.prix < editingMandat.prix) { notifBaissePrix(data, editingMandat.prix, data.prix); }
    setShowMandatForm(false); setEditingMandat(null);
  }

  var navItems = [
    {id:"mandats",    icon:"📋", label:"Mes mandats",   shortLabel:"Mandats",  active:tab==="mandats",    onClick:function(){setTab("mandats");}},
    {id:"locations",  icon:"🏠", label:"Mes locations",  shortLabel:"Locations",active:tab==="locations",  onClick:function(){setTab("locations");}},
    {id:"gestion",    icon:"🔑", label:"Mes gestions",   shortLabel:"Gestion",  active:tab==="gestion",    onClick:function(){setTab("gestion");}},
    {id:"prospection",icon:"🗺️", label:"Prospection",   shortLabel:"Prosp.",   active:tab==="prospection",onClick:function(){setTab("prospection");}},
    {id:"taches",     icon:"✅", label:"Mes tâches",     shortLabel:"Tâches",   active:tab==="taches",     onClick:function(){setTab("taches");},     badge:nbTasks||null},
    {id:"stats",      icon:"📊", label:"Mes stats",      shortLabel:"Stats",    active:tab==="stats",      onClick:function(){setTab("stats");}},
    {id:"leads",      icon:"📥", label:"Mes leads",      shortLabel:"Leads",    active:tab==="leads",      onClick:function(){setTab("leads");}},
    {id:"recherches", icon:"🔍", label:"Recherches",     shortLabel:"Rech.",    active:tab==="recherches", onClick:function(){setTab("recherches");}},
    {id:"messagerie", icon:"💬", label:"Messagerie",     shortLabel:"Msgs",     active:tab==="messagerie", onClick:function(){setTab("messagerie");}},
  ];

  var notifPerm = ctx.notifPerm || permissionActuelle();

  return (
    <AppShell navItems={navItems} title={tab==="mandats"?"📋 Mandats agence":tab==="locations"?"🏠 Mes locations":tab==="gestion"?"🔑 Mes gestions":tab==="prospection"?"🗺️ Prospection":tab==="taches"?"✅ Mes tâches":tab==="stats"?"📊 Mes stats":tab==="leads"?"📥 Mes leads":tab==="recherches"?"🔍 Recherches":"💬 Messagerie"}
      topbarActions={
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          {notifPerm!=="granted" && <button onClick={async function(){ await (ctx.demanderPermission||askPerm)(); }} style={{background:"#FFFBEB",border:"1px solid #FDE68A",borderRadius:8,padding:"5px 10px",fontSize:11,fontWeight:700,color:"#D97706",cursor:"pointer",fontFamily:"var(--font)",display:"flex",alignItems:"center",gap:4}}>{"🔔 Activer notifs"}</button>}
          {notifPerm==="granted" && <span style={{fontSize:11,color:"#059669",fontWeight:700}}>{"🔔 ✓"}</span>}
          {tab==="mandats" && <button className="btn btn-primary btn-sm" onClick={function(){setEditingMandat(null);setShowMandatForm(true);}}>{"+ Mandat"}</button>}
        </div>
      }>

      {/* ──────────── MANDATS ──────────── */}
      {tab==="mandats" && (
        <div>
          <div className="kpi-grid" style={{marginBottom:16}}>
            <KpiCard label="CA Stock" value={fmt(caStock)} color="var(--purple)" icon="📦" sub={active.filter(function(m){return m.typeMandat==="exclusif";}).length+" excl."}/>
            <KpiCard label="CA Signé" value={fmt(caSigne)} color="var(--amber)" icon="✍️" sub={compromis.length+" compromis"}/>
            <KpiCard label="Offres ce mois" value={offresMois.length} color="var(--blue)" icon="🤝" sub={offresMois.length>0?fmt(offresMois.reduce(function(s,m){return s+(m.commission||0);},0)):"Aucune offre"}/>
            <KpiCard label="CA Réalisé" value={fmt(caReal)} color="var(--red)" icon="🏆" sub={vendus.length+" ventes"}/>
          </div>
          {/* Filtres rapides */}
          <div style={{display:"flex",gap:6,marginBottom:12,flexWrap:"wrap"}}>
            <span style={{fontSize:12,color:"var(--g400)",alignSelf:"center"}}>{agenceMandats.length+" mandat(s)"}</span>
            <div style={{flex:1}}></div>
            <span style={{fontSize:11,background:"#EFF6FF",color:"var(--blue)",padding:"3px 10px",borderRadius:20,fontWeight:700}}>{"📋 Mes mandats : "+myMandats.length}</span>
            <span style={{fontSize:11,background:"var(--g100)",color:"var(--g500)",padding:"3px 10px",borderRadius:20,fontWeight:700}}>{"👥 Équipe : "+(agenceMandats.length-myMandats.length)}}</span>
          </div>
          {agenceMandats.map(function(m) {
            var isMine = m.agentId === currentUser.id;
            var agentProp = ctx.users.find(function(u){return u.id===m.agentId;});
            var exp = m.dateExpiration && diffDays(todayStr,m.dateExpiration)>=0 && diffDays(todayStr,m.dateExpiration)<=14;
            return (
              <div key={m.id} className="m-card" style={{borderLeft:"4px solid "+(isMine?"var(--blue)":m.statut==="vendu"?"var(--green)":m.statut==="compromis"?"var(--amber)":"var(--g200)"),marginBottom:10,opacity:isMine?1:0.85}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:4,alignItems:"center"}}>
                      <span style={{fontWeight:800,color:"var(--navy)"}}>{m.ref}</span>
                      <BadgeType type={m.typeMandat}/>
                      <BadgeStatut statut={m.statut}/>
                      {isMine && <span style={{background:"#EFF6FF",color:"var(--blue)",padding:"1px 7px",borderRadius:20,fontSize:10,fontWeight:700}}>{"✦ Mon mandat"}</span>}
                      {exp && <span className="badge" style={{background:"#FEF2F2",color:"var(--red)",border:"1px solid #FECACA"}}>{"⚠️ Expire bientôt"}</span>}
                    </div>
                    <div style={{fontSize:13,color:"var(--g700)",marginBottom:2}}>{m.adresse}</div>
                    {agentProp && <div style={{fontSize:11,color:"var(--g400)",display:"flex",alignItems:"center",gap:5}}>
                      <div style={{width:16,height:16,borderRadius:8,background:"#E63946",display:"inline-flex",alignItems:"center",justifyContent:"center",color:"#fff",fontWeight:800,fontSize:7}}>{agentProp.avatar}</div>
                      {isMine ? "Votre mandat" : agentProp.nom}
                    </div>}
                  </div>
                  <div style={{textAlign:"right",flexShrink:0,marginLeft:10}}>
                    <div style={{fontWeight:800,color:"var(--green)",fontSize:15}}>{fmt(m.commission)}</div>
                    <div style={{fontSize:11,color:"var(--g400)"}}>{fmt(m.prix)}</div>
                  </div>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:10,fontSize:12}}>
                  <div style={{background:"var(--g50)",borderRadius:8,padding:"7px 10px"}}>
                    <div style={{color:"var(--g400)",fontSize:10}}>{"Mandat"}</div>
                    <div style={{fontWeight:700}}>{fmtDate(m.dateMandat)}</div>
                  </div>
                  <div style={{background:exp?"#FEF2F2":"var(--g50)",borderRadius:8,padding:"7px 10px"}}>
                    <div style={{color:"var(--g400)",fontSize:10}}>{"Expiration"}</div>
                    <div style={{fontWeight:700,color:exp?"var(--red)":"inherit"}}>{fmtDate(m.dateExpiration)}</div>
                  </div>
                  {m.statut!=="mandat" && (
                    <div style={{background:"var(--g50)",borderRadius:8,padding:"7px 10px"}}>
                      <div style={{color:"var(--g400)",fontSize:10}}>{"CS"}</div>
                      <div style={{fontWeight:700,color:m.clausesSuspensivesLevees?"var(--green)":"var(--amber)"}}>{m.clausesSuspensivesLevees?"✅ Levées":"⏳ En attente"}</div>
                    </div>
                  )}
                  {m.dateSignature && (
                    <div style={{background:"var(--g50)",borderRadius:8,padding:"7px 10px"}}>
                      <div style={{color:"var(--g400)",fontSize:10}}>{"Signature"}</div>
                      <div style={{fontWeight:700}}>{fmtDate(m.dateSignature)}</div>
                    </div>
                  )}
                </div>
                {isMine
                  ? <button className="btn btn-secondary btn-sm w-full" onClick={function(){setEditingMandat(m);setShowMandatForm(true);}}>{"✏️ Modifier"}</button>
                  : <div style={{textAlign:"center",fontSize:11,color:"var(--g400)",padding:"6px",background:"var(--g50)",borderRadius:8}}>{"🔒 Consultation uniquement — mandat de "+( agentProp?agentProp.nom:"un collègue")}</div>
                }
              </div>
            );
          })}
          {agenceMandats.length===0 && (
            <div style={{textAlign:"center",padding:"40px 20px",color:"var(--g400)"}}>
              <div style={{fontSize:40,marginBottom:12}}>{"📋"}</div>
              <div style={{fontWeight:700,fontSize:15}}>{"Aucun mandat dans l'agence"}</div>
            </div>
          )}
        </div>
      )}

      {/* ──────────── LOCATIONS ──────────── */}
      {tab==="locations" && (
        <div>
          <div className="kpi-grid" style={{marginBottom:16}}>
            <KpiCard label="Locations" value={myLocs.length} color="var(--blue)" icon="🏠"/>
            <KpiCard label="Trouvées" value={myLocs.filter(function(l){return l.locataireTrouve;}).length} color="var(--green)" icon="✅" sub={fmt(caLoc)+" commissions"}/>
          </div>
          {myLocs.map(function(l) {
            return (
              <div key={l.id} className="m-card" style={{borderLeft:"4px solid "+(l.locataireTrouve?"var(--green)":"var(--amber)"),marginBottom:10}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                  <div>
                    <div style={{fontWeight:800,color:"var(--navy)"}}>{l.ref}</div>
                    <div style={{fontSize:13,color:"var(--g700)",marginTop:2}}>{l.adresse}</div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontWeight:700,color:"var(--green)"}}>{fmt(l.commission)}</div>
                    <div style={{fontSize:11,color:"var(--g400)"}}>{l.loyer+"€/mois"}</div>
                  </div>
                </div>
                <span className={"badge "+(l.locataireTrouve?"badge-vendu":"badge-compromis")}>{l.locataireTrouve?"✅ Locataire trouvé":"🔍 En recherche"}</span>
                {l.locataireTrouve && <div style={{fontSize:12,color:"var(--g500)",marginTop:6}}>{l.locatairePrenom+" "+l.locataireNom+" · "+l.locataireTel}</div>}
              </div>
            );
          })}
        </div>
      )}

      {/* ──────────── GESTION ──────────── */}
      {tab==="gestion" && (
        <div>
          <div className="kpi-grid" style={{marginBottom:16}}>
            <KpiCard label="Biens gérés" value={myGestion.length} color="var(--navy)" icon="🔑"/>
            <KpiCard label="Revenus/mois" value={fmt(caGest)} color="var(--green)" icon="💰"/>
            <KpiCard label="Revenus/an" value={fmt(caGest*12)} color="var(--purple)" icon="📅"/>
          </div>
          {myGestion.map(function(g) {
            return (
              <div key={g.id} className="m-card" style={{borderLeft:"4px solid var(--navy)",marginBottom:10}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                  <div>
                    <div style={{fontWeight:800,color:"var(--navy)"}}>{g.ref}</div>
                    <div style={{fontSize:13,color:"var(--g700)",marginTop:2}}>{g.adresse}</div>
                    <div style={{fontSize:12,color:"var(--g400)",marginTop:2}}>{"Prop. : "+g.proprietairePrenom+" "+g.proprietaireNom}</div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontWeight:700,color:"var(--green)"}}>{fmt(g.commissionMensuelle)+"/mois"}</div>
                    <div style={{fontSize:11,color:"var(--g400)"}}>{g.loyer+"€ loyer"}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ──────────── PROSPECTION ──────────── */}
      {tab==="prospection" && (
        <ProspectionMap currentUser={currentUser} isManager={false}/>
      )}

      {/* ──────────── TÂCHES ──────────── */}
      {tab==="taches" && (
        <div>
          {myTasks.length===0 ? (
            <div style={{textAlign:"center",padding:"40px 20px",color:"var(--g400)"}}>
              <div style={{fontSize:44,marginBottom:12}}>{"✅"}</div>
              <div style={{fontWeight:700,fontSize:15,color:"var(--navy)"}}>{"Aucune tâche en cours"}</div>
              <div style={{fontSize:13,marginTop:6}}>{"Votre manager vous assignera des tâches ici"}</div>
            </div>
          ) : myTasks.map(function(t) {
            var ech = t.echeance ? diffDays(todayStr,t.echeance) : null;
            return (
              <div key={t.id} className="m-card" style={{borderLeft:"4px solid "+(t.priorite==="haute"?"var(--red)":t.priorite==="moyenne"?"var(--amber)":"var(--blue)"),marginBottom:10}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6}}>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:800,color:"var(--navy)",marginBottom:4}}>{t.titre}</div>
                    {t.description && <div style={{fontSize:12,color:"var(--g500)",marginBottom:4}}>{t.description}</div>}
                    {ech!==null && <div style={{fontSize:12,fontWeight:700,color:ech<0?"var(--red)":ech<=3?"var(--amber)":"var(--green)"}}>{"📅 "+(ech<0?"Dépassé":ech===0?"Aujourd'hui":"J+"+ech)}</div>}
                  </div>
                  <span className={"badge "+(t.statut==="en_cours"?"badge-compromis":"badge-mandat")}>{t.statut==="en_cours"?"▶ En cours":"⏳ Attente"}</span>
                </div>
                <div style={{display:"flex",gap:8}}>
                  {t.statut==="en_attente" && (
                    <button className="btn btn-secondary btn-sm" style={{flex:1}} onClick={function(){setTasks(function(prev){return prev.map(function(x){return x.id===t.id?{...x,statut:"en_cours"}:x;});});}}>{"▶ Démarrer"}</button>
                  )}
                  <button className="btn btn-green btn-sm" style={{flex:2}} onClick={function(){setTasks(function(prev){return prev.map(function(x){return x.id===t.id?{...x,statut:"terminee"}:x;});});}}>{"✅ Marquer terminée"}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ──────────── STATS ──────────── */}
      {tab==="stats" && (
        <div>
          <div className="kpi-grid" style={{marginBottom:16}}>
            <KpiCard label="CA Total" value={fmt(caReal+caLoc)} color="var(--red)" icon="💎" sub="Transactions + Locations"/>
            <KpiCard label="CA Transactions" value={fmt(caReal)} color="var(--navy)" icon="🏆" sub={vendus.length+" ventes"}/>
            <KpiCard label="CA Locations" value={fmt(caLoc)} color="var(--blue)" icon="🏠"/>
            <KpiCard label="Gestion/mois" value={fmt(caGest)} color="var(--green)" icon="🔑"/>
          </div>
          {obj && (
            <div className="card" style={{marginBottom:16}}>
              <div className="card-header"><span className="card-title">{"🎯 Objectif "+new Date().getFullYear()}</span></div>
              <div className="card-body">
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
                  <span style={{color:"var(--g500)",fontSize:13}}>{"Objectif : "+fmt(obj.montantHT)}</span>
                  <span style={{fontWeight:800,color:progress>=100?"var(--green)":progress>=70?"var(--amber)":"var(--red)"}}>{progress+"%"}</span>
                </div>
                <div className="progress-bar" style={{height:12}}>
                  <div className="progress-fill" style={{width:progress+"%",background:progress>=100?"var(--green)":progress>=70?"var(--amber)":"var(--red)"}}></div>
                </div>
                <div style={{display:"flex",justifyContent:"space-between",marginTop:8,fontSize:12,color:"var(--g400)"}}>
                  <span>{"Réalisé : "+fmt(caReal)}</span>
                  <span>{"Reste : "+fmt(Math.max(0,obj.montantHT-caReal))}</span>
                </div>
              </div>
            </div>
          )}
          <div className="card">
            <div className="card-header"><span className="card-title">{"📊 Répartition mandats"}</span></div>
            <div className="card-body">
              {[{label:"Actifs",count:active.length,color:"var(--blue)"},{label:"Compromis",count:compromis.length,color:"var(--amber)"},{label:"Vendus",count:vendus.length,color:"var(--green)"}].map(function(r) {
                return (
                  <div key={r.label} style={{marginBottom:12}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                      <span style={{fontSize:13,fontWeight:600}}>{r.label}</span>
                      <span style={{fontWeight:800,color:r.color}}>{r.count}</span>
                    </div>
                    <div className="progress-bar"><div className="progress-fill" style={{width:(myMandats.length>0?r.count/myMandats.length*100:0)+"%",background:r.color}}></div></div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab==="leads" && <Leads/>}
      {tab==="recherches" && <Recherches/>}
      {tab==="messagerie" && <Messagerie/>}

            {showMandatForm && (
        <MandatForm initial={editingMandat} agents={ctx.users.filter(function(u){return (u.role==="agent"||u.role==="manager")&&u.agenceId===agenceId&&u.actif;})} agenceId={agenceId} onSave={saveMandat} onCancel={function(){setShowMandatForm(false);setEditingMandat(null);}}/>
      )}
    </AppShell>
  );
}
