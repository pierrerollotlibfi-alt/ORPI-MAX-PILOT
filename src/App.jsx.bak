import { useState, useEffect, useCallback, createContext, useContext } from "react";
import Login from "./components/Login";
import ManagerApp from "./components/ManagerApp";
import AgentApp from "./components/AgentApp";
import SetPassword from "./components/SetPassword";
import FirstPassword from "./components/FirstPassword";
import "./styles.css";

export const AppContext = createContext(null);
export const useApp = function() { return useContext(AppContext); };

// ─── HELPERS DATE ─────────────────────────────────────────────────────────────
var _today = new Date();
var daysAgo   = function(d) { return new Date(_today - d * 86400000).toISOString().slice(0,10); };
var daysAhead = function(d) { return new Date(_today.getTime() + d * 86400000).toISOString().slice(0,10); };

// ─── STORAGE KEYS (ne jamais changer) ────────────────────────────────────────
var SK = {
  users:       "orpi_data_users",
  agences:     "orpi_data_agences",
  mandats:     "orpi_data_mandats",
  locations:   "orpi_data_locations",
  gestion:     "orpi_data_gestion",
  invitations: "orpi_data_invitations",
  objectifs:   "orpi_data_objectifs",
  prospection: "orpi_data_prospection",
  prospConfig: "orpi_data_prosp_config",
  tasks:       "orpi_data_tasks",
  session:     "orpi_data_session",
};

// ─── DONNÉES INITIALES ────────────────────────────────────────────────────────
var INIT_USERS = [
  { id:"manager-1", nom:"Pierre Rollot",   email:"p.rollot@orpi.com",         password:null, role:"manager", agenceId:"agence-1", actif:true, createdAt:daysAgo(365), avatar:"PR", premierAcces:true,  invitationAcceptee:true },
  { id:"manager-2", nom:"Frédéric Carré",  email:"f.carre@orpi.com",           password:null, role:"manager", agenceId:"agence-1", actif:true, createdAt:daysAgo(365), avatar:"FC", premierAcces:true,  invitationAcceptee:true },
  { id:"agent-1",   nom:"Sophie Martin",   email:"s.martin@orpi-amiens.fr",   password:"martin2024",   role:"agent", niveau:"senior", agenceId:"agence-1", actif:true, createdAt:daysAgo(200), avatar:"SM", premierAcces:false, invitationAcceptee:true },
  { id:"agent-2",   nom:"Thomas Dupont",   email:"t.dupont@orpi-amiens.fr",   password:"dupont2024",   role:"agent", niveau:"junior", agenceId:"agence-1", actif:true, createdAt:daysAgo(150), avatar:"TD", premierAcces:false, invitationAcceptee:true },
  { id:"agent-3",   nom:"Amélie Bertrand", email:"a.bertrand@orpi-amiens.fr", password:"bertrand2024", role:"agent", niveau:"senior", agenceId:"agence-1", actif:true, createdAt:daysAgo(180), avatar:"AB", premierAcces:false, invitationAcceptee:true },
  { id:"agent-4",   nom:"Lucas Moreau",    email:"l.moreau@orpi-amiens.fr",   password:"moreau2024",   role:"agent", niveau:"junior", agenceId:"agence-1", actif:true, createdAt:daysAgo(90),  avatar:"LM", premierAcces:false, invitationAcceptee:true },
  { id:"agent-5",   nom:"Claire Fontaine", email:"c.fontaine@orpi-amiens.fr", password:"fontaine2024", role:"agent", niveau:"senior", agenceId:"agence-1", actif:true, createdAt:daysAgo(120), avatar:"CF", premierAcces:false, invitationAcceptee:true },
];
var INIT_AGENCES = [
  { id:"agence-1", nom:"ORPI Pro Amiens", ville:"Amiens", adresse:"15 Rue des Trois Cailloux, 80000 Amiens", telephone:"03 22 71 00 00", email:"contact@orpi-amiens.fr", actif:true, createdAt:daysAgo(365) }
];
var INIT_MANDATS = [
  { id:"m1",  ref:"MAN-001", typeMandat:"exclusif", adresse:"12 Rue Saint-Leu, Amiens",       prix:285000, commission:8550,  statut:"mandat",    agentId:"agent-1", agenceId:"agence-1", dateMandat:daysAgo(15),  dateExpiration:daysAhead(75),  dateCompromis:null,        dateSignature:null,          clausesSuspensivesLevees:false },
  { id:"m2",  ref:"MAN-002", typeMandat:"simple",   adresse:"8 Bd de Belfort, Amiens",         prix:195000, commission:5850,  statut:"compromis", agentId:"agent-2", agenceId:"agence-1", dateMandat:daysAgo(45),  dateExpiration:daysAhead(45),  dateCompromis:daysAgo(10), dateSignature:daysAhead(80), clausesSuspensivesLevees:false },
  { id:"m3",  ref:"MAN-003", typeMandat:"exclusif", adresse:"45 Rue de Noyon, Amiens",         prix:340000, commission:10200, statut:"vendu",     agentId:"agent-3", agenceId:"agence-1", dateMandat:daysAgo(90),  dateExpiration:daysAhead(0),   dateCompromis:daysAgo(60), dateSignature:daysAhead(5),  clausesSuspensivesLevees:true  },
  { id:"m4",  ref:"MAN-004", typeMandat:"exclusif", adresse:"3 Place Gambetta, Amiens",        prix:420000, commission:12600, statut:"compromis", agentId:"agent-1", agenceId:"agence-1", dateMandat:daysAgo(30),  dateExpiration:daysAhead(60),  dateCompromis:daysAgo(5),  dateSignature:daysAhead(90), clausesSuspensivesLevees:true  },
  { id:"m5",  ref:"MAN-005", typeMandat:"simple",   adresse:"22 Rue Gresset, Amiens",          prix:167000, commission:5010,  statut:"mandat",    agentId:"agent-4", agenceId:"agence-1", dateMandat:daysAgo(5),   dateExpiration:daysAhead(85),  dateCompromis:null,        dateSignature:null,          clausesSuspensivesLevees:false },
  { id:"m6",  ref:"MAN-006", typeMandat:"simple",   adresse:"7 Allée des Acacias, Longueau",   prix:255000, commission:7650,  statut:"mandat",    agentId:"agent-2", agenceId:"agence-1", dateMandat:daysAgo(80),  dateExpiration:daysAhead(10),  dateCompromis:null,        dateSignature:null,          clausesSuspensivesLevees:false },
  { id:"m7",  ref:"MAN-007", typeMandat:"exclusif", adresse:"18 Rue de Paris, Amiens",         prix:310000, commission:9300,  statut:"compromis", agentId:"agent-5", agenceId:"agence-1", dateMandat:daysAgo(55),  dateExpiration:daysAhead(35),  dateCompromis:daysAgo(20), dateSignature:daysAhead(60), clausesSuspensivesLevees:false },
  { id:"m8",  ref:"MAN-008", typeMandat:"simple",   adresse:"29 Rue Victor Hugo, Amiens",      prix:189000, commission:5670,  statut:"vendu",     agentId:"agent-3", agenceId:"agence-1", dateMandat:daysAgo(120), dateExpiration:daysAgo(5),     dateCompromis:daysAgo(80), dateSignature:daysAgo(10),   clausesSuspensivesLevees:true  },
  { id:"m9",  ref:"MAN-009", typeMandat:"exclusif", adresse:"54 Rue Delambre, Amiens",         prix:375000, commission:11250, statut:"mandat",    agentId:"agent-5", agenceId:"agence-1", dateMandat:daysAgo(25),  dateExpiration:daysAhead(65),  dateCompromis:null,        dateSignature:null,          clausesSuspensivesLevees:false },
  { id:"m10", ref:"MAN-010", typeMandat:"simple",   adresse:"11 Impasse des Lilas, Rivery",    prix:210000, commission:6300,  statut:"compromis", agentId:"agent-4", agenceId:"agence-1", dateMandat:daysAgo(60),  dateExpiration:daysAhead(30),  dateCompromis:daysAgo(15), dateSignature:daysAhead(75), clausesSuspensivesLevees:false },
  { id:"m11", ref:"MAN-011", typeMandat:"exclusif", adresse:"6 Rue des Jacobins, Amiens",      prix:298000, commission:8940,  statut:"vendu",     agentId:"agent-1", agenceId:"agence-1", dateMandat:daysAgo(200), dateExpiration:daysAgo(80),    dateCompromis:daysAgo(150),dateSignature:daysAgo(30),   clausesSuspensivesLevees:true  },
  { id:"m12", ref:"MAN-012", typeMandat:"simple",   adresse:"33 Rue Vulfran Warmé, Amiens",    prix:145000, commission:4350,  statut:"vendu",     agentId:"agent-2", agenceId:"agence-1", dateMandat:daysAgo(180), dateExpiration:daysAgo(60),    dateCompromis:daysAgo(120),dateSignature:daysAgo(15),   clausesSuspensivesLevees:false },
  { id:"m13", ref:"MAN-013", typeMandat:"exclusif", adresse:"19 Bd du Port, Amiens",           prix:520000, commission:15600, statut:"compromis", agentId:"agent-5", agenceId:"agence-1", dateMandat:daysAgo(20),  dateExpiration:daysAhead(70),  dateCompromis:daysAgo(3),  dateSignature:daysAhead(95), clausesSuspensivesLevees:false },
  { id:"m14", ref:"MAN-014", typeMandat:"simple",   adresse:"47 Av de la République, Amiens",  prix:175000, commission:5250,  statut:"mandat",    agentId:"agent-3", agenceId:"agence-1", dateMandat:daysAgo(10),  dateExpiration:daysAhead(80),  dateCompromis:null,        dateSignature:null,          clausesSuspensivesLevees:false },
  { id:"m15", ref:"MAN-015", typeMandat:"exclusif", adresse:"2 Rue du Maréchal Foch, Amiens",  prix:390000, commission:11700, statut:"vendu",     agentId:"agent-1", agenceId:"agence-1", dateMandat:daysAgo(300), dateExpiration:daysAgo(120),   dateCompromis:daysAgo(200),dateSignature:daysAgo(60),   clausesSuspensivesLevees:true  },
];
var INIT_LOCATIONS = [
  { id:"loc1", ref:"LOC-001", adresse:"5 Rue Delambre, Amiens",        loyer:750,  commission:750,  agentId:"agent-1", agenceId:"agence-1", dateSignature:daysAgo(10),  locataireNom:"Martin",  locatairePrenom:"Jean",   locataireTel:"06 12 34 56 78", locataireMail:"j.martin@email.fr",  locataireTrouve:true  },
  { id:"loc2", ref:"LOC-002", adresse:"12 Bd Jules Verne, Amiens",     loyer:920,  commission:920,  agentId:"agent-2", agenceId:"agence-1", dateSignature:daysAgo(25),  locataireNom:"Petit",   locatairePrenom:"Marie",  locataireTel:"06 23 45 67 89", locataireMail:"m.petit@email.fr",   locataireTrouve:true  },
  { id:"loc3", ref:"LOC-003", adresse:"8 Rue Saint-Leu, Amiens",       loyer:650,  commission:650,  agentId:"agent-3", agenceId:"agence-1", dateSignature:null,         locataireNom:"",        locatairePrenom:"",       locataireTel:"",               locataireMail:"",                   locataireTrouve:false },
  { id:"loc4", ref:"LOC-004", adresse:"33 Rue de Noyon, Amiens",       loyer:1100, commission:1100, agentId:"agent-1", agenceId:"agence-1", dateSignature:daysAgo(5),   locataireNom:"Durand",  locatairePrenom:"Pierre", locataireTel:"07 34 56 78 90", locataireMail:"p.durand@email.fr",  locataireTrouve:true  },
  { id:"loc5", ref:"LOC-005", adresse:"21 Av Faidherbe, Amiens",       loyer:880,  commission:880,  agentId:"agent-4", agenceId:"agence-1", dateSignature:null,         locataireNom:"",        locatairePrenom:"",       locataireTel:"",               locataireMail:"",                   locataireTrouve:false },
  { id:"loc6", ref:"LOC-006", adresse:"14 Rue Victor Hugo, Amiens",    loyer:590,  commission:590,  agentId:"agent-5", agenceId:"agence-1", dateSignature:daysAgo(40),  locataireNom:"Bernard", locatairePrenom:"Sophie", locataireTel:"06 45 67 89 01", locataireMail:"s.bernard@email.fr", locataireTrouve:true  },
];
var INIT_GESTION = [
  { id:"g1",  ref:"GES-001", adresse:"5 Rue Delambre, Amiens",         proprietaireNom:"Leclerc",  proprietairePrenom:"André",    loyer:750,  commissionPct:8, commissionMensuelle:60,  agentId:"agent-1", agenceId:"agence-1", dateDebutGestion:daysAgo(365), actif:true },
  { id:"g2",  ref:"GES-002", adresse:"12 Bd Jules Verne, Amiens",      proprietaireNom:"Rousseau", proprietairePrenom:"Isabelle", loyer:920,  commissionPct:8, commissionMensuelle:74,  agentId:"agent-2", agenceId:"agence-1", dateDebutGestion:daysAgo(290), actif:true },
  { id:"g3",  ref:"GES-003", adresse:"3 Rue Gresset, Amiens",          proprietaireNom:"Moreau",   proprietairePrenom:"Paul",     loyer:680,  commissionPct:8, commissionMensuelle:54,  agentId:"agent-3", agenceId:"agence-1", dateDebutGestion:daysAgo(180), actif:true },
  { id:"g4",  ref:"GES-004", adresse:"18 Rue de Paris, Amiens",        proprietaireNom:"Simon",    proprietairePrenom:"Claire",   loyer:1200, commissionPct:7, commissionMensuelle:84,  agentId:"agent-1", agenceId:"agence-1", dateDebutGestion:daysAgo(420), actif:true },
  { id:"g5",  ref:"GES-005", adresse:"45 Av de la République, Amiens", proprietaireNom:"Michel",   proprietairePrenom:"Laurent",  loyer:850,  commissionPct:8, commissionMensuelle:68,  agentId:"agent-4", agenceId:"agence-1", dateDebutGestion:daysAgo(95),  actif:true },
  { id:"g6",  ref:"GES-006", adresse:"9 Rue Vulfran Warmé, Amiens",    proprietaireNom:"Garcia",   proprietairePrenom:"Marie",    loyer:560,  commissionPct:8, commissionMensuelle:45,  agentId:"agent-5", agenceId:"agence-1", dateDebutGestion:daysAgo(200), actif:true },
  { id:"g7",  ref:"GES-007", adresse:"22 Rue Maréchal Foch, Amiens",   proprietaireNom:"Dupuis",   proprietairePrenom:"Robert",   loyer:1450, commissionPct:7, commissionMensuelle:102, agentId:"agent-2", agenceId:"agence-1", dateDebutGestion:daysAgo(510), actif:true },
  { id:"g8",  ref:"GES-008", adresse:"11 Bd de Belfort, Amiens",       proprietaireNom:"Fournier", proprietairePrenom:"Nathalie", loyer:790,  commissionPct:8, commissionMensuelle:63,  agentId:"agent-3", agenceId:"agence-1", dateDebutGestion:daysAgo(60),  actif:true },
];
var INIT_OBJECTIFS = [
  { agentId:"agent-1", agenceId:"agence-1", annee:2026, montantHT:40000 },
  { agentId:"agent-2", agenceId:"agence-1", annee:2026, montantHT:25000 },
  { agentId:"agent-3", agenceId:"agence-1", annee:2026, montantHT:35000 },
  { agentId:"agent-4", agenceId:"agence-1", annee:2026, montantHT:20000 },
  { agentId:"agent-5", agenceId:"agence-1", annee:2026, montantHT:38000 },
];

// ─── STORAGE ──────────────────────────────────────────────────────────────────
function save(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch(e) {}
}
function load(key, fallback) {
  try {
    var v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch(e) { return fallback; }
}
function loadOrInit(key, legacyKeys, init) {
  var v = load(key, null);
  if (v !== null) return v;
  for (var i = 0; i < legacyKeys.length; i++) {
    var old = load(legacyKeys[i], null);
    if (old !== null) { save(key, old); try { localStorage.removeItem(legacyKeys[i]); } catch(e) {} return old; }
  }
  save(key, init);
  return init;
}

// ─── SESSION ──────────────────────────────────────────────────────────────────
var SESSION_DAYS = 30;
function saveSession(userId) {
  try { localStorage.setItem(SK.session, JSON.stringify({ userId, exp: Date.now() + SESSION_DAYS * 86400000 })); } catch(e) {}
}
function loadSession(users) {
  try {
    var raw = localStorage.getItem(SK.session);
    if (!raw) return null;
    var s = JSON.parse(raw);
    if (!s || !s.exp || Date.now() > s.exp) { localStorage.removeItem(SK.session); return null; }
    return (users || []).find(function(u) { return u.id === s.userId && u.actif; }) || null;
  } catch(e) { return null; }
}
function clearSession() {
  try { localStorage.removeItem(SK.session); } catch(e) {}
}

// ─── EXPORT / IMPORT ─────────────────────────────────────────────────────────
function exportAllData(data) {
  var blob = new Blob([JSON.stringify({version:"orpi_v3", exportedAt:new Date().toISOString(), ...data}, null, 2)], {type:"application/json"});
  var url  = URL.createObjectURL(blob);
  var a    = document.createElement("a");
  var date = new Date().toLocaleDateString("fr-FR").replace(/\//g, "-");
  a.href = url; a.download = "orpi_sauvegarde_"+date+".json"; a.click();
  URL.revokeObjectURL(url);
}
function importAllData(file, callbacks) {
  var r = new FileReader();
  r.onload = function(e) {
    try {
      var d = JSON.parse(e.target.result);
      if (d.users)       { save(SK.users,       d.users);       callbacks.setUsers(d.users); }
      if (d.mandats)     { save(SK.mandats,      d.mandats);     callbacks.setMandatsRaw(d.mandats); }
      if (d.locations)   { save(SK.locations,    d.locations);   callbacks.setLocsRaw(d.locations); }
      if (d.gestion)     { save(SK.gestion,      d.gestion);     callbacks.setGestRaw(d.gestion); }
      if (d.objectifs)   { save(SK.objectifs,    d.objectifs);   callbacks.setObjRaw(d.objectifs); }
      if (d.prospection) { save(SK.prospection,  d.prospection); callbacks.setProspRaw(d.prospection); }
      if (d.tasks)       { save(SK.tasks,        d.tasks);       callbacks.setTasksRaw(d.tasks); }
      callbacks.onSuccess("✅ Données restaurées avec succès !");
    } catch(ex) { callbacks.onError("❌ Fichier invalide : " + ex.message); }
  };
  r.readAsText(file);
}

// ─── EMAIL INVITATION ─────────────────────────────────────────────────────────
function makeInvitationEmail(nom, agence, link) {
  return "Objet : Invitation à rejoindre " + (agence || "ORPI Pro Amiens") + "\n\nBonjour " + nom + ",\n\nVotre manager vous invite à rejoindre l'application de pilotage commercial.\n\nCréez votre compte ici :\n👉 " + link + "\n\nCe lien est personnel et à usage unique.\n\nCordialement,\nLa direction — " + (agence || "ORPI Pro Amiens");
}

// ─── APP ──────────────────────────────────────────────────────────────────────
export default function App() {
  // Init data
  var initUsers       = function() { return loadOrInit(SK.users,       ["orpi_data_users_v4","orpi_users_v4"],   INIT_USERS); };
  var initAgences     = function() { return loadOrInit(SK.agences,     ["orpi_agences_v4"],                      INIT_AGENCES); };
  var initMandats     = function() { return loadOrInit(SK.mandats,     ["orpi_mandats_v4","orpi_mandats_v1"],    INIT_MANDATS); };
  var initLocations   = function() { return loadOrInit(SK.locations,   ["orpi_locations_v4"],                    INIT_LOCATIONS); };
  var initGestion     = function() { return loadOrInit(SK.gestion,     ["orpi_gestion_v4"],                      INIT_GESTION); };
  var initInvitations = function() { return loadOrInit(SK.invitations, ["orpi_invitations_v4"],                  []); };
  var initObjectifs   = function() { return loadOrInit(SK.objectifs,   ["orpi_objectifs_v4"],                    INIT_OBJECTIFS); };
  var initProspection = function() { return loadOrInit(SK.prospection, [],                                       []); };
  var initProspConfig = function() { return loadOrInit(SK.prospConfig, [],                                       {delaiRappelMois:2}); };
  var initTasks       = function() { return load(SK.tasks, []); };

  var [users,       setUsersRaw]   = useState(initUsers);
  var [agences,     setAgencesRaw] = useState(initAgences);
  var [mandats,     setMandatsRaw] = useState(initMandats);
  var [locations,   setLocsRaw]    = useState(initLocations);
  var [gestion,     setGestRaw]    = useState(initGestion);
  var [invitations, setInvRaw]     = useState(initInvitations);
  var [objectifs,   setObjRaw]     = useState(initObjectifs);
  var [prospection, setProspRaw]   = useState(initProspection);
  var [prospConfig, setProspCfgRaw]= useState(initProspConfig);
  var [tasks,       setTasksRaw]   = useState(initTasks);

  // Session restaurée
  var [currentUser, setCurrentUser] = useState(function() { return loadSession(load(SK.users, INIT_USERS)); });
  var [page,        setPage]        = useState(function() { return loadSession(load(SK.users, INIT_USERS)) ? "app" : "login"; });
  var [invToken,    setInvToken]    = useState(null);
  var [pendingUser, setPendingUser] = useState(null);
  var [saveMsg,     setSaveMsg]     = useState(null);

  // Setters avec persistence
  var setUsers       = useCallback(function(u) { var v = typeof u==="function"?u(users):u;       setUsersRaw(v);    save(SK.users, v);       }, [users]);
  var setAgences     = useCallback(function(u) { var v = typeof u==="function"?u(agences):u;     setAgencesRaw(v);  save(SK.agences, v);     }, [agences]);
  var setMandats     = useCallback(function(u) { var v = typeof u==="function"?u(mandats):u;     setMandatsRaw(v);  save(SK.mandats, v);     }, [mandats]);
  var setLocations   = useCallback(function(u) { var v = typeof u==="function"?u(locations):u;   setLocsRaw(v);     save(SK.locations, v);   }, [locations]);
  var setGestion     = useCallback(function(u) { var v = typeof u==="function"?u(gestion):u;     setGestRaw(v);     save(SK.gestion, v);     }, [gestion]);
  var setInvitations = useCallback(function(u) { var v = typeof u==="function"?u(invitations):u; setInvRaw(v);      save(SK.invitations, v); }, [invitations]);
  var setObjectifs   = useCallback(function(u) { var v = typeof u==="function"?u(objectifs):u;   setObjRaw(v);      save(SK.objectifs, v);   }, [objectifs]);
  var setProspection = useCallback(function(u) { var v = typeof u==="function"?u(prospection):u; setProspRaw(v);    save(SK.prospection, v); }, [prospection]);
  var setProspConfig = useCallback(function(u) { var v = typeof u==="function"?u(prospConfig):u; setProspCfgRaw(v); save(SK.prospConfig, v); }, [prospConfig]);
  var setTasks       = useCallback(function(u) { var v = typeof u==="function"?u(tasks):u;       setTasksRaw(v);    save(SK.tasks, v);       }, [tasks]);

  // Vérif token invitation URL
  useEffect(function() {
    var params = new URLSearchParams(window.location.search);
    var token  = params.get("invite");
    if (token) { setInvToken(token); setPage("setpassword"); }
  }, []);

  // Connexion
  function handleLogin(email, pwd) {
    var u = users.find(function(x) { return x.email.toLowerCase()===email.toLowerCase() && x.actif; });
    if (!u) return "Email inconnu ou compte désactivé";
    if (u.role==="manager" && u.premierAcces && !u.password) { setPendingUser(u); setPage("firstpassword"); return null; }
    if (!u.password || u.password!==pwd) return "Mot de passe incorrect";
    if (u.role==="agent" && !u.invitationAcceptee) return "Votre compte est en attente d'activation";
    saveSession(u.id); setCurrentUser(u); setPage("app"); return null;
  }
  function handleLogout() { clearSession(); setCurrentUser(null); setPage("login"); }
  function handleFirstPassword(pwd) {
    var updated = {...pendingUser, password:pwd, premierAcces:false};
    setUsers(function(prev) { return prev.map(function(u) { return u.id===pendingUser.id ? updated : u; }); });
    saveSession(updated.id); setCurrentUser(updated); setPendingUser(null); setPage("app");
  }

  // Invitation agent
  function inviterAgent(data, agenceId) {
    var token  = Math.random().toString(36).slice(2) + Date.now().toString(36);
    var agence = agences.find(function(a) { return a.id===agenceId; });
    var newUser = {
      id:"agent-"+Date.now(), nom:data.nom, email:data.email,
      password:null, role:"agent", niveau:data.niveau||"junior",
      agenceId:agenceId, actif:true, createdAt:new Date().toISOString().slice(0,10),
      avatar:data.nom.split(" ").map(function(n){return n[0];}).join("").slice(0,2).toUpperCase(),
      invitationAcceptee:false, premierAcces:true,
    };
    var link  = window.location.origin+window.location.pathname+"?invite="+token;
    var email = makeInvitationEmail(data.nom, agence && agence.nom, link);
    var inv   = { token, userId:newUser.id, email:data.email, createdAt:new Date().toISOString(), used:false, emailMessage:email };
    setUsers(function(prev) { return [...prev, newUser]; });
    setInvitations(function(prev) { return [...prev, inv]; });
    return { success:true, link, token, emailMessage:email };
  }

  // Activation compte agent
  function activerCompte(token, pwd) {
    var inv = invitations.find(function(i) { return i.token===token && !i.used; });
    if (!inv) return "Lien invalide ou expiré";
    setUsers(function(prev) { return prev.map(function(u) { return u.id===inv.userId ? {...u, password:pwd, invitationAcceptee:true, premierAcces:false} : u; }); });
    setInvitations(function(prev) { return prev.map(function(i) { return i.token===token ? {...i, used:true} : i; }); });
    return null;
  }

  // Export/Import données
  function handleExport() {
    exportAllData({ users, agences, mandats, locations, gestion, objectifs, prospection, tasks });
    setSaveMsg("✅ Sauvegarde exportée !");
    setTimeout(function() { setSaveMsg(null); }, 3000);
  }
  function handleImport(file) {
    importAllData(file, {
      setUsers, setMandatsRaw, setLocsRaw, setGestRaw, setObjRaw, setProspRaw, setTasksRaw,
      onSuccess: function(msg) { setSaveMsg(msg); setTimeout(function() { setSaveMsg(null); }, 4000); },
      onError:   function(msg) { setSaveMsg(msg); setTimeout(function() { setSaveMsg(null); }, 5000); },
    });
  }

  var ctx = {
    currentUser, users, agences, mandats, locations, gestion, invitations, objectifs, prospection, prospConfig, tasks,
    setUsers, setAgences, setMandats, setLocations, setGestion, setInvitations, setObjectifs, setProspection, setProspConfig, setTasks,
    handleLogout, inviterAgent, activerCompte, handleExport, handleImport, saveMsg,
  };

  if (page==="setpassword") return (
    <AppContext.Provider value={ctx}>
      <SetPassword token={invToken} onSuccess={function() { setPage("login"); window.history.replaceState({}, "", window.location.pathname); }}/>
    </AppContext.Provider>
  );
  if (page==="firstpassword" && pendingUser) return (
    <AppContext.Provider value={ctx}>
      <FirstPassword user={pendingUser} onSuccess={handleFirstPassword} onCancel={function(){setPage("login");}}/>
    </AppContext.Provider>
  );
  if (page==="login" || !currentUser) return (
    <AppContext.Provider value={ctx}>
      <Login onLogin={handleLogin}/>
    </AppContext.Provider>
  );
  return (
    <AppContext.Provider value={ctx}>
      {currentUser.role==="manager" && <ManagerApp/>}
      {currentUser.role==="agent"   && <AgentApp/>}
    </AppContext.Provider>
  );
}
