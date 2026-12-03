import React, { useState, useMemo } from "react";
import { supabase, isDemo, toggleLocalMode, hasEnvCredentials } from "../api/supabase";
import { C, card, inp, lbl, btn, ghostBtn } from "../styles/theme";

function getPasswordStrength(pwd) {
  if (!pwd) return { score: 0, label: "", color: C.borderMd, pct: 0 };
  let score = 0;
  if (pwd.length >= 6) score += 1;
  if (pwd.length >= 8) score += 1;
  if (/[0-9]/.test(pwd)) score += 1;
  if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

  if (score <= 1) return { score: 1, label: "Weak", color: C.red, pct: 33 };
  if (score <= 3) return { score: 2, label: "Moderate", color: C.amber, pct: 66 };
  return { score: 3, label: "Strong", color: C.green, pct: 100 };
}

function isValidEmail(e) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
}

export function LoginPage({ onLogin }) {
  const [email,           setEmail]           = useState("admin@timetableai.com");
  const [password,        setPassword]        = useState("admin123");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword,    setShowPassword]    = useState(false);
  const [showConfirm,     setShowConfirm]     = useState(false);
  const [err,             setErr]             = useState("");
  const [loading,         setLoading]         = useState(false);
  const [mode,            setMode]            = useState("login");

  const pwdStrength = useMemo(() => getPasswordStrength(password), [password]);

  const submit = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setErr("Please fill in both email and password.");
      return;
    }

    if (!isValidEmail(cleanEmail)) {
      setErr("Please enter a valid email address (e.g. name@college.edu).");
      return;
    }

    if (password.length < 6) {
      setErr("Password must be at least 6 characters long.");
      return;
    }

    if (mode === "signup") {
      if (password !== confirmPassword) {
        setErr("Passwords do not match. Please re-enter.");
        return;
      }
      if (password.length < 8) {
        setErr("For strong security, choose a password of at least 8 characters.");
        return;
      }
    }

    setLoading(true);
    setErr("");

    try {
      let res;
      if (mode === "signup") {
        res = await supabase.auth.signUp({ email: cleanEmail, password });
        if (res.error) throw res.error;

        let session = res.data?.session;

        // If Supabase didn't automatically return a session on signUp, attempt immediate sign-in:
        if (!session) {
          const signInRes = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
          if (signInRes.data?.session) {
            session = signInRes.data.session;
          }
        }

        // If session is available, immediately go to the app!
        if (session) {
          onLogin(session);
          setLoading(false);
          return;
        }

        // If the Supabase project strictly mandates email link verification:
        setErr("✓ Account registered! Check your inbox to confirm your email, or click Sign In.");
        setMode("login");
        setLoading(false);
        return;
      } else {
        res = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (res.error) throw res.error;
        onLogin(res.data.session);
      }
    } catch (e) {
      const msg = e.message || "Authentication failed";
      if (!isDemo && (msg.includes("fetch") || msg.includes("network") || msg.includes("Failed to fetch"))) {
        setErr("Cannot reach Supabase. Your Supabase project may be paused in your Supabase dashboard, or credentials are invalid. You can switch to Local Mode below.");
      } else if (msg.toLowerCase().includes("invalid login credentials")) {
        setErr("Invalid login credentials. If this email is not yet registered in your Supabase project, click 'Create Account' above to sign up first, or click 'Switch to Local Demo Mode' below for instant offline access.");
      } else {
        setErr(msg);
      }
    }
    setLoading(false);
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "'DM Sans', sans-serif",
      backgroundImage: "linear-gradient(135deg, rgba(15, 23, 42, 0.62) 0%, rgba(15, 23, 42, 0.75) 100%), url('/campus-bg.png')",
      backgroundSize: "cover",
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
      backgroundAttachment: "fixed",
      padding: "24px 16px"
    }}>

      <div style={{
        background: "rgba(255, 255, 255, 0.96)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        border: "1px solid rgba(255, 255, 255, 0.8)",
        borderRadius: 20,
        padding: "40px 36px",
        width: "100%",
        maxWidth: 430,
        boxSizing: "border-box",
        boxShadow: "0 24px 60px rgba(0, 0, 0, 0.35), 0 4px 12px rgba(0, 0, 0, 0.12)"
      }}>

        {/* Header */}
        <div style={{ textAlign:"center", marginBottom:30 }}>
          <img src="/image.png" alt="Logo" style={{ width:90, height:90, marginBottom:14, objectFit:"contain" }} />
          <h1 style={{ fontFamily:"'Playfair Display',serif", fontSize:26,
            fontWeight:700, color:C.text, margin:"0 0 6px" }}>ANNAMALAI UNIVERSITY</h1>
          <p style={{ fontSize:13, color:C.textSm, margin:"0 0 10px" }}>TimetableAI Optimizer</p>
          <div style={{ display:"flex", alignItems:"center", gap:6, justifyContent:"center" }}>
            <div style={{ width:8, height:8, borderRadius:"50%", background: isDemo ? C.amber : C.green }} />
            <span style={{ fontSize:11, color: isDemo ? C.amber : C.green, fontWeight:600 }}>
              {isDemo ? "Local Mode (Offline Storage)" : "Connected to Supabase (Live)"}
            </span>
          </div>
        </div>

        {/* Mode Toggle */}
        <div style={{ display:"flex", background:C.bg2, padding:3, borderRadius:10, marginBottom:22, gap:3 }}>
          {[["login","Sign In"],["signup","Create Account"]].map(([m,l])=>(
            <button key={m} onClick={()=>{ setMode(m); setErr(""); }}
              style={{ flex:1, padding:"8px 0", borderRadius:8, border:"none",
                background:mode===m?C.bg1:"transparent",
                color:mode===m?C.indigo:C.textMd,
                fontWeight:mode===m?700:500, fontSize:13, cursor:"pointer",
                fontFamily:"'DM Sans',sans-serif",
                boxShadow:mode===m?"0 1px 3px rgba(28,25,23,.06)":"none" }}>{l}</button>
          ))}
        </div>

        {/* Form */}
        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          {/* Email */}
          <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
            <label style={lbl}>Email Address</label>
            <input style={inp()} type="email" value={email} onChange={e=>setEmail(e.target.value)}
              placeholder="admin@college.edu" onKeyDown={e=>e.key==="Enter"&&submit()} />
          </div>

          {/* Password */}
          <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <label style={lbl}>Password</label>
              {mode === "signup" && password && (
                <span style={{ fontSize:10, fontWeight:700, color:pwdStrength.color }}>
                  {pwdStrength.label}
                </span>
              )}
            </div>
            <div style={{ position:"relative" }}>
              <input 
                style={{ ...inp(), paddingRight: 40 }} 
                type={showPassword ? "text" : "password"} 
                value={password} 
                onChange={e=>setPassword(e.target.value)}
                placeholder="••••••••" 
                onKeyDown={e=>e.key==="Enter"&&submit()} 
              />
              <button 
                type="button" 
                onClick={()=>setShowPassword(!showPassword)}
                title={showPassword ? "Hide password" : "Show password"}
                style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", fontSize:14, color:C.textSm, padding:4 }}>
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>

            {/* Password strength progress bar in signup mode */}
            {mode === "signup" && password.length > 0 && (
              <div style={{ marginTop: 4 }}>
                <div style={{ height: 4, background: C.bg2, borderRadius: 2, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${pwdStrength.pct}%`, background: pwdStrength.color, transition: "width .3s, background .3s" }} />
                </div>
                <div style={{ display: "flex", gap: 12, marginTop: 6, fontSize: 10, color: C.textSm }}>
                  <span style={{ color: password.length >= 8 ? C.green : C.textSm }}>● 8+ chars</span>
                  <span style={{ color: /[0-9]/.test(password) ? C.green : C.textSm }}>● Number</span>
                  <span style={{ color: /[^A-Za-z0-9]/.test(password) || (/[a-z]/.test(password) && /[A-Z]/.test(password)) ? C.green : C.textSm }}>● Mixed/Symbol</span>
                </div>
              </div>
            )}
          </div>

          {/* Confirm Password (only in signup mode) */}
          {mode === "signup" && (
            <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
              <label style={lbl}>Confirm Password</label>
              <div style={{ position:"relative" }}>
                <input 
                  style={{ ...inp(), paddingRight: 40, borderColor: confirmPassword && confirmPassword !== password ? C.red : undefined }} 
                  type={showConfirm ? "text" : "password"} 
                  value={confirmPassword} 
                  onChange={e=>setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password" 
                  onKeyDown={e=>e.key==="Enter"&&submit()} 
                />
                <button 
                  type="button" 
                  onClick={()=>setShowConfirm(!showConfirm)}
                  title={showConfirm ? "Hide password" : "Show password"}
                  style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", fontSize:14, color:C.textSm, padding:4 }}>
                  {showConfirm ? "🙈" : "👁️"}
                </button>
              </div>
              {confirmPassword && confirmPassword !== password && (
                <span style={{ fontSize:11, color:C.red, marginTop:2 }}>Passwords do not match</span>
              )}
            </div>
          )}

          {/* Error / Feedback Message */}
          {err && (
            <div style={{ background: err.startsWith("✓")?C.greenLt:C.redLt,
              border:`1px solid ${err.startsWith("✓")?C.greenBd:C.redBd}`,
              borderRadius:8, padding:"10px 14px", fontSize:13, lineHeight:1.5,
              color: err.startsWith("✓")?C.green:C.red }}>
              {err}
              {!isDemo && (
                <div style={{ marginTop: 10 }}>
                  <button 
                    onClick={() => toggleLocalMode(true)}
                    style={{ ...btn(C.amber, "#fff", { padding: "6px 12px", fontSize: 12 }), width: "100%" }}>
                    ⚡ Switch to Offline Demo Mode
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Submit Button */}
          <button style={btn(C.indigo,"#fff",{ padding:"12px 20px", fontSize:14, width:"100%", marginTop:4,
            boxShadow:"0 2px 8px rgba(67,56,202,.25)", opacity:loading ? 0.7 : 1 })}
            onClick={submit} disabled={loading}>
            {loading ? "Please wait…" : mode==="signup" ? "Create Account & Enter →" : "Sign In →"}
          </button>
          {mode === "login" && (
            <div style={{ textAlign: "center", marginTop: 8 }}>
              <button
                type="button"
                onClick={async () => {
                  const cleanEmail = email.trim().toLowerCase();
                  if (!isValidEmail(cleanEmail)) {
                    setErr("Please enter a valid email to reset password.");
                    return;
                  }
                  setLoading(true);
                  setErr("");
                  try {
                    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
                      redirectTo: window.location.origin,
                    });
                    if (error) throw error;
                    setErr("✓ Password reset email sent. Check your inbox.");
                  } catch (e) {
                    setErr(e.message || "Failed to send reset email.");
                  }
                  setLoading(false);
                }}
                style={btn(C.amber, "#fff", { padding: "8px 12px", fontSize: 13, marginTop: 4 })}
              >
                Forgot Password?
              </button>
            </div>
          )}

          {/* Mode switch helper link */}
          <div style={{ textAlign: "center", marginTop: 6 }}>
            <button 
              onClick={() => toggleLocalMode()} 
              style={{ background: "none", border: "none", color: C.textSm, fontSize: 12, cursor: "pointer", textDecoration: "underline", fontFamily: "'DM Sans',sans-serif" }}>
              {isDemo ? "Switch to Live Supabase Mode" : "Switch to Offline Demo Mode"}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}