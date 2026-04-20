import { useState } from "react";
import { useApp } from "../App";
import { dbLoad, supabaseConfigured } from "../supabase";

export default function Login({ onLogin }) {
  var ctx = useApp();
  var [email,      setEmail]      = useState("");
  var [pwd,        setPwd]        = useState("");
  var [pwd2,       setPwd2]       = useState("");
  var [error,      setError]      = useState("");
  var [loading,    setLoading]    = useState(false);
  var [mode,       setMode]       = useState("email"); // email | login | create
  var [foundUser,  setFoundUser]  = useState(null);
  var [freshUsers, setFreshUsers] = useState(null);
  var [debug,      setDebug]      = useState("");

  // ÉTAPE 1 : vérifier l'email
  async function checkEmail() {
    var e = email.trim().toLowerCase();
    if (!e) { setError("Saisissez votre adresse email"); return; }
    setLoading(true); setError(""); setDebug("");

    // Charger les users depuis Supabase si configuré, sinon localStorage/ctx
    var pool = ctx.users || [];
    if (supabaseConfigured) {
      try {
        var sb = await dbLoad("users", null);
        if (sb && sb.length > 0) { pool = sb; setFreshUsers(sb); }
        else { setDebug("⚠️ Supabase vide — utilisation des données locales"); }
      } catch(ex) {
        setDebug("⚠️ Supabase inaccessible — utilisation des données locales");
      }
    }

    setLoading(false);
    var u = pool.find(function(x){ return x.email && x.email.toLowerCase()===e; });

    if (!u) {
      setError("Email non trouvé. Vérifiez avec votre manager que le compte a bien été créé.");
      return;
    }
    if (!u.actif) {
      setError("Ce compte est désactivé. Contactez votre manager.");
      return;
    }

    setFoundUser(u);

    if (!u.password) {
      // Première connexion — créer mot de passe
      setMode("create");
    } else {
      // Compte activé — connexion normale
      setMode("login");
    }
  }

  // ÉTAPE 2a : connexion normale
  function submitLogin() {
    setLoading(true); setError("");
    setTimeout(function() {
      var pool = freshUsers || undefined;
      var err = onLogin(email.trim(), pwd, pool);
      if (err) { setError(err); setLoading(false); }
    }, 200);
  }

  // ÉTAPE 2b : créer le mot de passe (première activation)
  function submitCreate() {
    if (pwd.length < 6)  { setError("Minimum 6 caractères"); return; }
    if (pwd !== pwd2)    { setError("Les mots de passe ne correspondent pas"); return; }
    setLoading(true); setError("");

    var pool = freshUsers || ctx.users || [];
    var result = ctx.activerCompteEmail(email.trim(), pwd, pool);

    if (!result || result.error) {
      setError(result ? result.error : "Erreur lors de l'activation");
      setLoading(false);
      return;
    }

    // Connexion immédiate avec les users tout frais
    var errLogin = onLogin(email.trim(), pwd, result.updatedUsers);
    if (errLogin) { setError(errLogin); setLoading(false); }
  }

  function reset() {
    setMode("email"); setPwd(""); setPwd2("");
    setError(""); setFoundUser(null); setFreshUsers(null); setDebug("");
  }

  return (
    <div style={{minHeight:"100vh",background:"linear-gradient(145deg,#1D3557 0%,#2a4a7a 50%,#E63946 100%)",display:"flex",alignItems:"center",justifyContent:"center",padding:16,fontFamily:"var(--font)"}}>
      <div style={{background:"#fff",borderRadius:22,padding:"38px 32px",width:"100%",maxWidth:420,boxShadow:"0 40px 100px rgba(0,0,0,0.25)"}}>

        {/* Logo */}
        <div style={{display:"flex",justifyContent:"center",marginBottom:22}}>
          <div style={{background:"#E63946",borderRadius:14,padding:"12px 24px"}}>
            <div style={{color:"#fff",fontWeight:900,fontSize:18,letterSpacing:1}}>{"ORPI"}</div>
            <div style={{color:"rgba(255,255,255,0.7)",fontSize:9,letterSpacing:3}}>{"DÉCLIC IMMO"}</div>
          </div>
        </div>
        <h1 style={{textAlign:"center",fontSize:19,fontWeight:800,color:"#1D3557",marginBottom:4}}>{"Pilotage Commercial"}</h1>
        <p style={{textAlign:"center",color:"#94A3B8",fontSize:12,marginBottom:22}}>{"ORPI Pro Amiens"}</p>

        {/* Erreur */}
        {error && (
          <div style={{background:"#FEF2F2",border:"1px solid #FECACA",borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:13,color:"#DC2626",fontWeight:600}}>
            {"⚠️ "+error}
          </div>
        )}
        {debug && (
          <div style={{background:"#FFFBEB",border:"1px solid #FDE68A",borderRadius:10,padding:"8px 12px",marginBottom:12,fontSize:11,color:"#92400E"}}>
            {debug}
          </div>
        )}

        {/* ── ÉTAPE 1 : Email ── */}
        <div className="form-group" style={{marginBottom:14}}>
          <label className="form-label">{"Adresse email"}</label>
          <div style={{display:"flex",gap:8}}>
            <input
              type="email" className="form-input"
              placeholder="votre@email.fr"
              value={email}
              onChange={function(e){ setEmail(e.target.value); setError(""); if(mode!=="email") reset(); }}
              onKeyDown={function(e){ if(e.key==="Enter" && mode==="email") checkEmail(); }}
              autoComplete="email"
              style={{flex:1}}
            />
            {mode==="email" && (
              <button className="btn btn-secondary btn-sm" onClick={checkEmail} disabled={loading} style={{flexShrink:0}}>
                {loading ? "…" : "→"}
              </button>
            )}
            {mode!=="email" && (
              <button onClick={reset} style={{background:"var(--g100)",border:"none",borderRadius:8,padding:"0 12px",cursor:"pointer",fontSize:12,color:"var(--g500)",fontFamily:"var(--font)",flexShrink:0}}>
                {"✕"}
              </button>
            )}
          </div>
        </div>

        {/* ── ÉTAPE 2a : Connexion normale ── */}
        {mode==="login" && (
          <div>
            <div style={{background:"#EFF6FF",border:"1px solid #BFDBFE",borderRadius:10,padding:"8px 14px",marginBottom:14,fontSize:12,color:"#1D4ED8",fontWeight:600}}>
              {"👤 Compte trouvé : "+(foundUser ? foundUser.nom : "")+" — Saisissez votre mot de passe"}
            </div>
            <div className="form-group" style={{marginBottom:14}}>
              <label className="form-label">{"Mot de passe"}</label>
              <input type="password" className="form-input" placeholder="••••••••" value={pwd}
                onChange={function(e){ setPwd(e.target.value); setError(""); }}
                onKeyDown={function(e){ if(e.key==="Enter") submitLogin(); }}
                autoComplete="current-password" autoFocus/>
            </div>
            <button className="btn btn-primary" style={{width:"100%",padding:13,fontSize:15,justifyContent:"center"}} onClick={submitLogin} disabled={loading}>
              {loading ? "Connexion…" : "Se connecter →"}
            </button>
          </div>
        )}

        {/* ── ÉTAPE 2b : Première activation ── */}
        {mode==="create" && (
          <div>
            <div style={{background:"#F0FDF4",border:"1px solid #A7F3D0",borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:13,color:"#065F46",fontWeight:700}}>
              {"✅ Bienvenue "+(foundUser ? foundUser.nom : "")+" ! Choisissez votre mot de passe."}
            </div>
            <div className="form-group" style={{marginBottom:12}}>
              <label className="form-label">{"Nouveau mot de passe"}</label>
              <input type="password" className="form-input" placeholder="Minimum 6 caractères" value={pwd}
                onChange={function(e){ setPwd(e.target.value); setError(""); }}
                autoComplete="new-password" autoFocus/>
            </div>
            <div className="form-group" style={{marginBottom:16}}>
              <label className="form-label">{"Confirmer"}</label>
              <input type="password" className="form-input" placeholder="Répétez votre mot de passe" value={pwd2}
                onChange={function(e){ setPwd2(e.target.value); setError(""); }}
                onKeyDown={function(e){ if(e.key==="Enter") submitCreate(); }}
                autoComplete="new-password"/>
            </div>
            <button className="btn btn-primary" style={{width:"100%",padding:13,fontSize:15,justifyContent:"center",background:"#10B981"}} onClick={submitCreate} disabled={loading}>
              {loading ? "Activation…" : "✅ Activer mon compte →"}
            </button>
            <button onClick={reset} style={{width:"100%",marginTop:8,background:"none",border:"none",color:"#94A3B8",fontSize:12,cursor:"pointer",fontFamily:"var(--font)"}}>
              {"← Changer d'email"}
            </button>
          </div>
        )}

        {/* Aide première connexion */}
        {mode==="email" && (
          <p style={{textAlign:"center",fontSize:11,color:"#94A3B8",marginTop:14,lineHeight:1.5}}>
            {"Première connexion : saisissez votre email et cliquez →\nL'app vous guidera pour créer votre mot de passe."}
          </p>
        )}

      </div>
    </div>
  );
}
