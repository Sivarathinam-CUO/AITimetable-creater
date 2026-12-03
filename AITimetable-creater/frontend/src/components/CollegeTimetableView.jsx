import React, { useState } from "react";
import { C, card, btn, ghostBtn, outlineBtn, inp } from "../styles/theme";

const BREAK_COL = { id: "break", label: "BREAK", isBreak: true };
const LUNCH_COL = { id: "lunch", label: "LUNCH", isLunch: true };

function buildColumns(slots) {
  // Insert break after slot 2 (11:00-11:15 approx) and lunch slot naturally
  const usable = slots.filter(s => !s.isLunch);
  const lunch  = slots.find(s => s.isLunch);
  const cols = [];
  usable.forEach((s, i) => {
    cols.push({ ...s, colIndex: i + 1 });
    if (i === 1) cols.push({ ...BREAK_COL, id: "break", label: "BREAK\n11:00-11:15", colIndex: "B" });
  });
  // Insert lunch in middle if present
  if (lunch) {
    const midIdx = cols.findIndex(c => c.start === "12:00" || c.label?.includes("12"));
    if (midIdx >= 0) {
      cols.splice(midIdx, 0, { ...LUNCH_COL, id: "lunch", label: "LUNCH\n12:50-1:30", colIndex: "L" });
    }
  }
  return cols;
}

function cellBg(cell) {
  if (!cell || cell.isLunch) return "#FEF9C3";
  if (cell.isBreak) return "#E0F2FE";
  if (cell.isLab || cell.isBatch || cell.isBatchSummary) return "#F3E8FF";
  if (cell.isActivity) return "#F0FDF4";
  if (cell.isTutorial) return "#ECFDF5";
  return "#FFFFFF";
}

function cellColor(cell) {
  if (!cell) return C.text;
  if (cell.isLab || cell.isBatch || cell.isBatchSummary) return "#7C3AED";
  if (cell.isActivity) return "#065F46";
  return "#1C1917";
}

// Build a row-based view: for each day, each slot → cell
function buildDayRow(dayGrid, cols) {
  const row = [];
  let skip = 0;
  for (let ci = 0; ci < cols.length; ci++) {
    if (skip > 0) { skip--; continue; }
    const col = cols[ci];
    if (col.isBreak) { row.push({ col, cell: null, span: 1, isBreak: true }); continue; }
    if (col.isLunch) { row.push({ col, cell: null, span: 1, isLunch: true }); continue; }
    const cell = dayGrid?.[col.id] || null;
    // Detect lab span: if isLab and totalHours > 1, look ahead
    let span = 1;
    if (cell && (cell.isLab || cell.isBatch || cell.isBatchSummary) && cell.totalHours > 1 && cell.hourIndex === 1) {
      // Count how many consecutive slots this lab spans in cols
      for (let fwd = ci + 1; fwd < cols.length && span < (cell.totalHours || 4); fwd++) {
        const nextCol = cols[fwd];
        if (nextCol.isBreak || nextCol.isLunch) break;
        const nextCell = dayGrid?.[nextCol.id];
        if (nextCell && (nextCell.subject === cell.subject || nextCell.teacherId === cell.teacherId) && nextCell.isLab) {
          span++;
        } else break;
      }
      skip = span - 1;
    }
    row.push({ col, cell, span });
  }
  return row;
}

export function CollegeTimetableView({ result, classes, staff, subjects, days, slots, show }) {
  const [selClass, setSelClass] = useState(classes[0]?.id || "");
  const [selBatch, setSelBatch] = useState("all");
  const [exporting, setExporting] = useState(false);

  const { timetable, teacherView } = result;
  const batchMeta = result.batchMeta || {};
  const classBatches = batchMeta[selClass] || [];
  const activeEntityId = (selBatch !== "all" && selBatch) ? selBatch : selClass;
  const currentGrid = timetable[activeEntityId] || timetable[selClass] || {};

  const cls = classes.find(c => c.id === selClass);
  const cols = buildColumns(slots);

  // Period numbers for header (skip break/lunch)
  let periodNum = 0;

  // Course table from subjects
  const classSubjects = subjects.filter(s => s.classId === selClass);

  const exportPDF = async () => {
    setExporting(true);
    try {
      const loadScript = src => new Promise((res,rej) => {
        if (document.querySelector(`script[src="${src}"]`)) { res(); return; }
        const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s);
      });
      await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");
      await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js");
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      const el = document.getElementById("college-timetable-print");
      doc.text(`${cls?.dept || "Department"} — ${cls?.name || ""} Timetable`, 14, 12);
      const rows = days.map(day => {
        const dayGrid = currentGrid[day] || {};
        const r = [day];
        slots.forEach(slot => {
          const cell = dayGrid[slot.id];
          r.push(cell ? (cell.isLunch ? "LUNCH" : cell.subject || "") : "");
        });
        return r;
      });
      doc.autoTable({ head: [["Day", ...slots.map(s => s.label)]], body: rows, startY: 18, styles: { fontSize: 7 } });
      doc.save(`${cls?.name || "timetable"}.pdf`);
    } catch(e) { show?.("PDF Failed: " + e.message); }
    setExporting(false);
  };

  return (
    <div id="college-timetable-print" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12 }}>

      {/* Controls */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
        <select style={{ padding: "7px 12px", borderRadius: 8, border: `1.5px solid ${C.border}`, fontSize: 13, background: "#fff" }}
          value={selClass} onChange={e => { setSelClass(e.target.value); setSelBatch("all"); }}>
          {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {classBatches.length > 0 && (
          <select style={{ padding: "7px 12px", borderRadius: 8, border: "1.5px solid #DDD6FE", fontSize: 13, background: "#FAF5FF", color: "#7C3AED" }}
            value={selBatch} onChange={e => setSelBatch(e.target.value)}>
            <option value="all">Full Class View</option>
            {classBatches.map(b => <option key={b.entityId} value={b.entityId}>{b.label} — {b.studentCount} students</option>)}
          </select>
        )}
        <button style={{ ...outlineBtn(C.indigo), marginLeft: "auto" }} onClick={exportPDF} disabled={exporting}>
          {exporting ? "Exporting..." : "⬇ Export PDF"}
        </button>
      </div>

      {/* Header */}
      <div style={{ background: "#1C3557", color: "#fff", textAlign: "center", padding: "10px 0 6px", borderRadius: "8px 8px 0 0" }}>
        <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>
          DEPARTMENT OF {(cls?.dept || "ENGINEERING").toUpperCase()}
        </div>
        <div style={{ fontSize: 11, marginTop: 2, opacity: 0.85 }}>AY 2025–2026 — ODD SEMESTER — CLASS TIME TABLE</div>
      </div>

      {/* Meta row */}
      <div style={{ display: "flex", justifyContent: "space-between", background: "#EFF6FF", border: "1px solid #BFDBFE", padding: "6px 14px", fontSize: 11, color: "#1E3A5F" }}>
        <span><b>Class & Semester:</b> {cls?.name} Year {cls?.year}</span>
        <span><b>Dept:</b> {cls?.dept}</span>
        {selBatch !== "all" && (() => { const b = classBatches.find(x => x.entityId === selBatch); return b ? <span><b>Batch:</b> {b.label} ({b.studentCount} students)</span> : null; })()}
      </div>

      {/* Main timetable grid */}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11, minWidth: 700 }}>
          <thead>
            {/* Time header */}
            <tr style={{ background: "#1C3557", color: "#fff" }}>
              <th style={{ border: "1px solid #374151", padding: "6px 10px", minWidth: 70, textAlign: "center", fontSize: 10 }}>DAY / PERIOD</th>
              {cols.map((col, i) => {
                if (!col.isBreak && !col.isLunch) periodNum++;
                const pn = (!col.isBreak && !col.isLunch) ? periodNum : null;
                return (
                  <th key={col.id + i} style={{ border: "1px solid #374151", padding: "4px 6px", textAlign: "center", background: col.isBreak ? "#0369A1" : col.isLunch ? "#92400E" : "#1C3557", minWidth: col.isBreak || col.isLunch ? 50 : 90 }}>
                    {col.isBreak || col.isLunch ? (
                      <div style={{ fontSize: 9, fontWeight: 700 }}>{col.label.split("\n")[0]}<br /><span style={{ opacity: 0.8 }}>{col.label.split("\n")[1]}</span></div>
                    ) : (
                      <>
                        <div style={{ fontSize: 9, opacity: 0.75 }}>{col.start}–{col.end}</div>
                        <div style={{ fontWeight: 700, fontSize: 12 }}>{pn}</div>
                      </>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {days.map((day, di) => {
              const dayGrid = currentGrid[day] || {};
              const rowCells = buildDayRow(dayGrid, cols);
              return (
                <tr key={day} style={{ background: di % 2 === 0 ? "#FAFAFA" : "#F3F4F6" }}>
                  <td style={{ border: "1px solid #D1D5DB", padding: "6px 10px", fontWeight: 700, fontSize: 12, textAlign: "center", background: "#1C3557", color: "#fff", whiteSpace: "nowrap" }}>
                    {day.slice(0, 3).toUpperCase()}
                  </td>
                  {rowCells.map((rc, rci) => {
                    const { col, cell, span, isBreak, isLunch: isLunchCol } = rc;
                    if (isBreak) return (
                      <td key={col.id + rci} style={{ border: "1px solid #D1D5DB", background: "#BAE6FD", textAlign: "center", fontWeight: 700, fontSize: 10, color: "#0369A1", padding: "4px 2px", writingMode: "vertical-rl", transform: "rotate(180deg)", width: 24 }}>
                        BREAK
                      </td>
                    );
                    if (isLunchCol) return (
                      <td key={col.id + rci} style={{ border: "1px solid #D1D5DB", background: "#FEF3C7", textAlign: "center", fontWeight: 700, fontSize: 10, color: "#92400E", padding: "4px 2px", writingMode: "vertical-rl", transform: "rotate(180deg)", width: 24 }}>
                        LUNCH
                      </td>
                    );
                    if (cell?.isLunch) return (
                      <td key={col.id + rci} colSpan={span} style={{ border: "1px solid #D1D5DB", background: "#FEF3C7", textAlign: "center", fontWeight: 700, fontSize: 10, color: "#92400E", padding: "6px 4px" }}>
                        LUNCH
                      </td>
                    );
                    const isLabCell = cell && (cell.isLab || cell.isBatch || cell.isBatchSummary);
                    const teacher = cell?.teacherId ? staff.find(t => t.id === cell.teacherId) : null;
                    // Short teacher code (initials of last name)
                    const tCode = teacher ? teacher.name.split(" ").slice(-1)[0].slice(0, 3).toUpperCase() : (cell?.teacherName?.split(" ").slice(-1)[0]?.slice(0, 3)?.toUpperCase() || "");
                    return (
                      <td key={col.id + rci} colSpan={span} style={{
                        border: "1px solid #D1D5DB",
                        background: isLabCell ? "#F5F3FF" : cell?.isActivity ? "#F0FDF4" : cell?.isTutorial ? "#ECFDF5" : cell ? "#FFFFFF" : "#F9FAFB",
                        textAlign: "center", verticalAlign: "middle",
                        padding: cell?.isLabRotation && !cell?.isBatch ? "4px 6px" : "5px 4px", fontSize: 11,
                        borderLeft: isLabCell ? "3px solid #7C3AED" : undefined,
                      }}>
                        {cell ? (
                          cell.isLabRotation && !cell.isBatch ? (
                            <div style={{ textAlign: "center" }}>
                              <div style={{ fontWeight: 800, color: "#7C3AED", fontSize: 10, letterSpacing: "0.04em", marginBottom: 3 }}>
                                🔄 LAB ROTATION (60 STU)
                              </div>
                              <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                                <div style={{ background: "#EDE9FE", border: "1px solid #DDD6FE", borderRadius: 4, padding: "3px 6px", textAlign: "left", fontSize: 10 }}>
                                  <span style={{ fontWeight: 700, color: "#6D28D9" }}>Batch A (30): </span>
                                  <span style={{ fontWeight: 600, color: "#1F2937" }}>{cell.batchA?.subject}</span>
                                  <div style={{ fontSize: 9, color: "#6B7280" }}>{cell.batchA?.teacherName} · {cell.batchA?.roomName}</div>
                                </div>
                                <div style={{ background: "#F5F3FF", border: "1px solid #DDD6FE", borderRadius: 4, padding: "3px 6px", textAlign: "left", fontSize: 10 }}>
                                  <span style={{ fontWeight: 700, color: "#6D28D9" }}>Batch B (30): </span>
                                  <span style={{ fontWeight: 600, color: "#1F2937" }}>{cell.batchB?.subject}</span>
                                  <div style={{ fontSize: 9, color: "#6B7280" }}>{cell.batchB?.teacherName} · {cell.batchB?.roomName}</div>
                                </div>
                              </div>
                              {span > 1 && <div style={{ fontSize: 8, color: "#9333EA", marginTop: 2, fontWeight: 700 }}>{span}H CONTINUOUS LAB</div>}
                            </div>
                          ) : (
                            <>
                              <div style={{ fontWeight: 700, color: isLabCell ? "#7C3AED" : "#1C1917", lineHeight: 1.3, fontSize: span > 1 ? 12 : 11 }}>
                                {cell.subject}
                              </div>
                              {cell.batchLabel && <div style={{ fontSize: 9, color: "#9333EA", fontWeight: 600 }}>{cell.batchLabel} ({cell.studentCount || 30} students)</div>}
                              {cell.roomName && <div style={{ fontSize: 9, color: "#6B7280" }}>{cell.roomName}</div>}
                              {(tCode || cell.teacherName) && <div style={{ fontSize: 9, color: "#6B7280", marginTop: 1 }}>({tCode || cell.teacherName})</div>}
                              {isLabCell && span > 1 && <div style={{ fontSize: 8, color: "#9333EA", marginTop: 1 }}>{span}H LAB</div>}
                            </>
                          )
                        ) : (
                          <span style={{ color: "#D1D5DB", fontSize: 10 }}>—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Course Details Table */}
      <div style={{ marginTop: 20, border: "1px solid #D1D5DB", borderRadius: 6, overflow: "hidden" }}>
        <div style={{ background: "#1C3557", color: "#fff", padding: "7px 14px", fontSize: 12, fontWeight: 700 }}>Course Details</div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
          <thead>
            <tr style={{ background: "#EFF6FF" }}>
              <th style={{ border: "1px solid #D1D5DB", padding: "6px 10px", textAlign: "left" }}>Course Code</th>
              <th style={{ border: "1px solid #D1D5DB", padding: "6px 10px", textAlign: "left" }}>Course Name</th>
              <th style={{ border: "1px solid #D1D5DB", padding: "6px 10px", textAlign: "left" }}>Staff Name</th>
              <th style={{ border: "1px solid #D1D5DB", padding: "6px 10px", textAlign: "center" }}>Tot. Hrs</th>
              <th style={{ border: "1px solid #D1D5DB", padding: "6px 10px", textAlign: "center" }}>Type</th>
            </tr>
          </thead>
          <tbody>
            {classSubjects.map((sub, i) => {
              const t = staff.find(x => x.id === sub.teacherId);
              return (
                <tr key={sub.id} style={{ background: i % 2 === 0 ? "#fff" : "#F9FAFB" }}>
                  <td style={{ border: "1px solid #D1D5DB", padding: "5px 10px", color: "#4338CA", fontWeight: 600 }}>
                    {sub.name.split(" ").map(w => w[0]).join("").slice(0, 6).toUpperCase()}
                  </td>
                  <td style={{ border: "1px solid #D1D5DB", padding: "5px 10px" }}>{sub.name}</td>
                  <td style={{ border: "1px solid #D1D5DB", padding: "5px 10px" }}>{t?.name || "—"}</td>
                  <td style={{ border: "1px solid #D1D5DB", padding: "5px 10px", textAlign: "center" }}>{sub.hoursPerWeek}</td>
                  <td style={{ border: "1px solid #D1D5DB", padding: "5px 10px", textAlign: "center" }}>
                    <span style={{ background: sub.isLab ? "#F3E8FF" : "#EEF2FF", color: sub.isLab ? "#7C3AED" : "#4338CA", padding: "2px 8px", borderRadius: 10, fontWeight: 600, fontSize: 10 }}>
                      {sub.isLab ? "LAB" : "THEORY"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Signature row */}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16, fontSize: 11, color: "#374151" }}>
        <div><b>Class Advisor:</b> {staff[0]?.name || "—"}</div>
        <div style={{ borderTop: "1px solid #374151", paddingTop: 4, textAlign: "center", minWidth: 140 }}>Signature of HoD</div>
      </div>
    </div>
  );
}