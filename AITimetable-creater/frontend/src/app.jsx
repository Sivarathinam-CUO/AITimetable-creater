import React, { useState, useEffect, useCallback } from "react";
import { supabase, mapStaff, mapClass, mapSubject, mapRoom, mapTimetable } from "./api/supabase";
import { DEFAULT_DAYS, DEFAULT_SLOTS } from "./logic/utils";
import { C, FONT_IMPORT } from "./styles/theme";
import { Toast, Spinner } from "./components/Common";
import { LoginPage } from "./components/LoginPage";
import { NavBar } from "./components/NavBar";
import { Dashboard } from "./components/Dashboard";
import { StaffPage, ClassesPage, SubjectsPage, RoomsPage, TimeSlotsPage, ConfigPage, GeneratePage, TimetablePage } from "./components/Pages";
import { StatsPage } from "./components/StatsPage";
import { OnboardingTour, useTour } from "./components/OnboardingTour";
import { BatchLabPage } from "./components/BatchLabPage";

export default function App() {
  const [session, setSession] = useState(null);
  const [page,    setPage]    = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [toast,   setToast]   = useState(null);

  // Data State
  const [staff,    setStaff]    = useState([]);
  const [classes,  setClasses]  = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [rooms,    setRooms]    = useState([]);
  const [days,     setDays]     = useState(DEFAULT_DAYS);
  const [slots,    setSlots]    = useState(DEFAULT_SLOTS);
  const [history,  setHistory]  = useState([]);
  const [result,   setResult]   = useState(null);

  const { showTour, finishTour } = useTour();

  // Admin detection – fetch role from Supabase "users" table
  const [isAdmin, setIsAdmin] = useState(false);
  const fetchAdminRole = useCallback(async (email) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('role')
        .eq('email', email)
        .single();
      if (error) throw error;
      setIsAdmin(data.role === 'admin');
    } catch (e) {
      console.warn('Failed to fetch admin role:', e.message);
      setIsAdmin(false);
    }
  }, []);

  const showToast = useCallback((msg, type = "error") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: s } = await supabase.from("staff").select("*").order("created_at");
      const { data: c } = await supabase.from("classes").select("*").order("created_at");
      const { data: b } = await supabase.from("subjects").select("*").order("created_at");
      const { data: r } = await supabase.from("rooms").select("*").order("created_at");
      const { data: h } = await supabase.from("timetables").select("*").order("generated_at", { ascending: false });

      if (s) setStaff(s.map(mapStaff));
      if (c) setClasses(c.map(mapClass));
      if (b) setSubjects(b.map(mapSubject));
      if (r) setRooms(r.map(mapRoom));
      if (h) {
        setHistory(h.map(mapTimetable));
        if (h[0]) setResult(mapTimetable(h[0]));
      }
    } catch (e) { showToast(e.message); }
    setLoading(false);
  }, [showToast]);

useEffect(() => {
  // Retrieve initial session
  supabase.auth.getSession()
    .then((res) => {
      const session = res?.data?.session || null;
      setSession(session);
      if (session) {
        fetchData();
        fetchAdminRole(session.user.email);
      } else {
        setLoading(false);
      }
    })
    .catch((err) => {
      console.warn("Could not retrieve session:", err);
      setLoading(false);
    });

  // Listen for auth state changes
  const subResult = supabase.auth.onAuthStateChange((_event, session) => {
    setSession(session);
    if (session) {
      fetchData();
      fetchAdminRole(session.user.email);
    } else {
      setLoading(false);
    }
  });
  const subscription = subResult?.data?.subscription;
  return () => subscription?.unsubscribe?.();
}, [fetchData, fetchAdminRole]);


  if (loading) return <div style={{ height:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:C.bg0 }}><Spinner /></div>;
  if (!session) return <LoginPage onLogin={(sess) => { setSession(sess); if (sess) fetchData(); }} />;

  return (
    <div style={{ minHeight:"100vh", background:C.bg0, fontFamily:"'DM Sans',sans-serif" }}>
      <style>{`@import url('${FONT_IMPORT}'); @keyframes spin { to { transform: rotate(360deg); } }`}</style>
      
      <NavBar 
        page={page} 
        setPage={setPage} 
        userEmail={session.user.email}
        hasResult={!!result}
        onLogout={async () => { await supabase.auth.signOut(); setSession(null); }}
      />
                                      
      <main className="main-content">
        {toast && <Toast {...toast} onClose={() => setToast(null)} />}

        {page === "dashboard" && (
          <Dashboard 
            staff={staff} classes={classes} subjects={subjects} rooms={rooms} 
            result={result} setResult={setResult} setPage={setPage} loading={loading}
            setStaff={setStaff} setClasses={setClasses} setSubjects={setSubjects} setRooms={setRooms}
            showToast={showToast}
            isAdmin={isAdmin}
          />
        )}
        {page === "staff"    && <StaffPage staff={staff} setStaff={setStaff} show={showToast} />}
        {page === "classes"  && <ClassesPage classes={classes} setClasses={setClasses} show={showToast} />}
        {page === "subjects" && <SubjectsPage subjects={subjects} setSubjects={setSubjects} staff={staff} classes={classes} show={showToast} />}
        {page === "rooms"    && <RoomsPage rooms={rooms} setRooms={setRooms} show={showToast} />}
        {page === "slots"    && <TimeSlotsPage slots={slots} setSlots={setSlots} days={days} setDays={setDays} show={showToast} />}
        {page === "config"   && <ConfigPage days={days} setDays={setDays} show={showToast} />}
        {page === "generate" && (
          <GeneratePage 
            staff={staff} classes={classes} subjects={subjects} rooms={rooms} 
            days={days} slots={slots}
            setResult={setResult} setHistory={setHistory} setPage={setPage} show={showToast}
          />
        )}
        {page === "timetable" && (
          <TimetablePage 
            result={result} setResult={setResult} 
            classes={classes} staff={staff}
            subjects={subjects}
            days={days} slots={slots}
            show={showToast} 
          />
        )}
        {page === "stats" && (
          <StatsPage 
            staff={staff} 
            classes={classes} 
            subjects={subjects} 
            rooms={rooms} 
            result={result} 
          />
        )}
        {page === "batchlab" && (
          <BatchLabPage
            classes={classes}
            subjects={subjects}
            rooms={rooms}
            staff={staff}
            days={days}
            slots={slots}
            result={result}
            setResult={setResult}
            show={showToast}
          />
        )}
      </main>

      {showTour && <OnboardingTour onFinish={finishTour} setPage={setPage} />}
    </div>
  );
}