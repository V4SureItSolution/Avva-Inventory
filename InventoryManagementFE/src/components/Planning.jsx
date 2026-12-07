import React, { useState, useMemo } from "react";
import {
  FolderKanban,
  Plus,
  Search,
  Edit,
  Trash2,
  Calendar,
  User,
  RotateCcw,
  X,
  Layers,
  FileSpreadsheet,
  FileText
} from "lucide-react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { leftAlignWorksheet } from "../utils/exportUtils";

const STATUS_OPTIONS = ["Planning", "In Progress", "Completed", "On Hold"];
const PRIORITY_OPTIONS = ["Low", "Medium", "High", "Critical"];

const STATUS_CONFIG = {
  Planning: { bg: "rgba(59, 130, 246, 0.15)", color: "#60a5fa", border: "rgba(59, 130, 246, 0.3)" },
  "In Progress": { bg: "rgba(245, 158, 11, 0.15)", color: "#fbbf24", border: "rgba(245, 158, 11, 0.3)" },
  Completed: { bg: "rgba(16, 185, 129, 0.15)", color: "#34d399", border: "rgba(16, 185, 129, 0.3)" },
  "On Hold": { bg: "rgba(239, 68, 68, 0.15)", color: "#f87171", border: "rgba(239, 68, 68, 0.3)" },
};

const PRIORITY_COLORS = {
  Low: "#34d399",
  Medium: "#fbbf24",
  High: "#f97316",
  Critical: "#ef4444",
};

const BLANK = {
  title: "",
  description: "",
  status: "Planning",
  priority: "Medium",
  assigned_to: "",
  due_date: "",
};

export default function Planning() {
  const [architectures, setArchitectures] = useState([
    {
      id: 1,
      title: "CRM Customer Journey & Pipeline",
      description: "Define end-to-end customer lifecycle stages from initial enquiry, visit tracking to post-sales warranty service.",
      status: "In Progress",
      priority: "High",
      assigned_to: "Product Team",
      due_date: "2026-12-15",
    },
    {
      id: 2,
      title: "Inventory Stock Automated Alerts",
      description: "Trigger real-time threshold notifications when items fall below low stock limits.",
      status: "Completed",
      priority: "Critical",
      assigned_to: "Dev Team",
      due_date: "2026-11-20",
    },
    {
      id: 3,
      title: "Multi-branch Invoicing & Service Sync",
      description: "Integrate workshop service job cards directly with POS employee billing engine.",
      status: "Planning",
      priority: "Medium",
      assigned_to: "Operations",
      due_date: "2026-12-30",
    },
  ]);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [filterStatus, setFilterStatus] = useState("All");
  const [search, setSearch] = useState("");

  const openAdd = () => {
    setForm(BLANK);
    setEditingId(null);
    setShowModal(true);
  };

  const openEdit = (item) => {
    setForm({ ...item });
    setEditingId(item.id);
    setShowModal(true);
  };

  const handleSave = (e) => {
    if (e) e.preventDefault();
    if (!form.title.trim()) {
      alert("Title is required");
      return;
    }
    if (editingId) {
      setArchitectures((prev) =>
        prev.map((a) => (a.id === editingId ? { ...form, id: editingId } : a))
      );
    } else {
      setArchitectures((prev) => [...prev, { ...form, id: Date.now() }]);
    }
    setShowModal(false);
  };

  const handleDelete = (id) => {
    if (window.confirm("Delete this architecture item?")) {
      setArchitectures((prev) => prev.filter((a) => a.id !== id));
    }
  };

  const filtered = useMemo(() => {
    return architectures.filter((a) => {
      const matchStatus = filterStatus === "All" || a.status === filterStatus;
      const q = search.toLowerCase();
      const matchSearch =
        a.title.toLowerCase().includes(q) ||
        (a.description || "").toLowerCase().includes(q) ||
        (a.assigned_to || "").toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [architectures, filterStatus, search]);

  const counts = useMemo(() => {
    return STATUS_OPTIONS.reduce((acc, s) => {
      acc[s] = architectures.filter((a) => a.status === s).length;
      return acc;
    }, {});
  }, [architectures]);

  const exportToExcel = () => {
    if (!architectures.length) return;
    const data = filtered.map((a) => ({
      Title: a.title,
      Description: a.description || "",
      Status: a.status,
      Priority: a.priority,
      "Assigned To": a.assigned_to || "N/A",
      "Due Date": a.due_date || "N/A",
    }));
    const ws = leftAlignWorksheet(XLSX.utils.json_to_sheet(data));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Architecture Planning");
    XLSX.writeFile(wb, `crm_planning_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  const exportToPDF = () => {
    if (!architectures.length) return;
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.setTextColor(30, 41, 59);
    doc.text("CRM Architecture Planning", 14, 15);
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 22);

    const headers = [["Title", "Status", "Priority", "Assigned To", "Due Date"]];
    const rows = filtered.map((a) => [
      a.title,
      a.status,
      a.priority,
      a.assigned_to || "-",
      a.due_date || "-",
    ]);

    autoTable(doc, {
      startY: 28,
      head: headers,
      body: rows,
      theme: "grid",
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: "bold", halign: "left" },
      styles: { fontSize: 8, cellPadding: 3, halign: "left" },
    });

    doc.save(`crm_planning_${new Date().toISOString().split("T")[0]}.pdf`);
  };

  const styles = {
    container: {
      padding: "24px",
      color: "#f8fafc",
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      maxWidth: "1500px",
      margin: "0 auto",
    },
    header: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: "24px",
      flexWrap: "wrap",
      gap: "16px",
    },
    titleSection: {
      display: "flex",
      alignItems: "center",
      gap: "14px",
    },
    titleIconWrap: {
      width: "52px",
      height: "52px",
      borderRadius: "14px",
      background: "linear-gradient(135deg, rgba(59, 130, 246, 0.25), rgba(37, 99, 235, 0.15))",
      border: "1px solid rgba(59, 130, 246, 0.4)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: "#60a5fa",
      boxShadow: "0 8px 16px rgba(0, 0, 0, 0.25)",
    },
    title: {
      fontSize: "26px",
      fontWeight: "800",
      color: "#f8fafc",
      letterSpacing: "-0.02em",
      display: "flex",
      alignItems: "center",
      gap: "10px",
      margin: 0,
    },
    subtitle: {
      color: "#94a3b8",
      fontSize: "13px",
      marginTop: "4px",
    },
    badgeLive: {
      background: "rgba(59, 130, 246, 0.2)",
      color: "#60a5fa",
      border: "1px solid rgba(59, 130, 246, 0.4)",
      padding: "2px 9px",
      borderRadius: "20px",
      fontSize: "11px",
      fontWeight: "600",
      display: "inline-flex",
      alignItems: "center",
      gap: "5px",
    },
    actionGroup: {
      display: "flex",
      alignItems: "center",
      gap: "10px",
      flexWrap: "wrap",
    },
    btn: {
      padding: "9px 14px",
      borderRadius: "8px",
      fontWeight: "600",
      fontSize: "13px",
      border: "none",
      cursor: "pointer",
      display: "inline-flex",
      alignItems: "center",
      gap: "8px",
      transition: "all 0.2s ease",
      outline: "none",
    },
    btnPrimary: {
      background: "linear-gradient(135deg, #3b82f6, #1d4ed8)",
      color: "#ffffff",
      boxShadow: "0 4px 12px rgba(59, 130, 246, 0.3)",
    },
    btnSecondary: {
      background: "#1e293b",
      color: "#e2e8f0",
      border: "1px solid #334155",
    },
    btnExcel: {
      background: "#1e293b",
      color: "#34d399",
      border: "1px solid rgba(52, 211, 153, 0.3)",
    },
    btnPdf: {
      background: "#1e293b",
      color: "#f87171",
      border: "1px solid rgba(248, 113, 113, 0.3)",
    },
    statsGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
      gap: "16px",
      marginBottom: "24px",
    },
    statCard: {
      background: "linear-gradient(145deg, #1e293b, #0f172a)",
      border: "1px solid #334155",
      borderRadius: "14px",
      padding: "18px 20px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      boxShadow: "0 10px 25px rgba(0, 0, 0, 0.25)",
    },
    statIconWrap: (color, bg) => ({
      width: "46px",
      height: "46px",
      borderRadius: "12px",
      background: bg,
      border: `1px solid ${color}`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: color,
    }),
    statLabel: {
      fontSize: "12px",
      fontWeight: "600",
      color: "#94a3b8",
      textTransform: "uppercase",
      letterSpacing: "0.5px",
      marginBottom: "4px",
    },
    statValue: {
      fontSize: "22px",
      fontWeight: "800",
      color: "#f8fafc",
    },
    filterCard: {
      background: "linear-gradient(145deg, #1e293b, #0f172a)",
      borderRadius: "14px",
      border: "1px solid #334155",
      padding: "18px 20px",
      marginBottom: "20px",
      boxShadow: "0 8px 20px rgba(0, 0, 0, 0.2)",
    },
    filterRowTop: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      flexWrap: "wrap",
      gap: "12px",
      marginBottom: "16px",
    },
    timeFilters: {
      display: "flex",
      alignItems: "center",
      gap: "6px",
      flexWrap: "wrap",
    },
    timePill: (active) => ({
      padding: "6px 14px",
      borderRadius: "8px",
      fontSize: "12px",
      fontWeight: "600",
      border: active ? "1px solid #3b82f6" : "1px solid #334155",
      background: active ? "rgba(59, 130, 246, 0.2)" : "#0f172a",
      color: active ? "#60a5fa" : "#94a3b8",
      cursor: "pointer",
      transition: "all 0.2s ease",
    }),
    inputWrapper: {
      position: "relative",
      width: "100%",
    },
    inputIcon: {
      position: "absolute",
      left: "12px",
      top: "50%",
      transform: "translateY(-50%)",
      color: "#64748b",
    },
    input: {
      width: "100%",
      padding: "9px 12px 9px 36px",
      background: "#0f172a",
      color: "#f8fafc",
      border: "1px solid #334155",
      borderRadius: "8px",
      fontSize: "13px",
      outline: "none",
      boxSizing: "border-box",
    },
    tableContainer: {
      background: "linear-gradient(145deg, #1e293b, #0f172a)",
      borderRadius: "14px",
      border: "1px solid #334155",
      overflow: "hidden",
      boxShadow: "0 12px 30px rgba(0, 0, 0, 0.3)",
      marginBottom: "20px",
    },
    table: {
      width: "100%",
      borderCollapse: "collapse",
      fontSize: "13px",
      textAlign: "left",
    },
    th: {
      padding: "12px 16px",
      background: "#0f172a",
      color: "#94a3b8",
      fontSize: "11px",
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: "0.6px",
      borderBottom: "1px solid #334155",
      whiteSpace: "nowrap",
    },
    tr: {
      borderBottom: "1px solid #1e293b",
      transition: "background-color 0.15s ease",
    },
    td: {
      padding: "13px 16px",
      color: "#f1f5f9",
      verticalAlign: "middle",
    },
    actionBtn: {
      padding: "5px 10px",
      borderRadius: "6px",
      border: "1px solid #334155",
      background: "#0f172a",
      color: "#cbd5e1",
      cursor: "pointer",
      transition: "all 0.15s ease",
      fontSize: "12px",
      fontWeight: "600",
      display: "inline-flex",
      alignItems: "center",
      gap: "4px",
    },
    modalOverlay: {
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: "rgba(0, 0, 0, 0.8)",
      backdropFilter: "blur(6px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 9999,
      padding: "20px",
    },
    modalContent: {
      background: "linear-gradient(145deg, #1e293b, #0f172a)",
      borderRadius: "16px",
      border: "1px solid #334155",
      width: "100%",
      maxWidth: "640px",
      maxHeight: "90vh",
      overflowY: "auto",
      boxShadow: "0 25px 60px rgba(0, 0, 0, 0.6)",
      color: "#f8fafc",
    },
    modalHeader: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "20px 24px",
      borderBottom: "1px solid #334155",
      background: "rgba(15, 23, 42, 0.6)",
    },
    modalBody: {
      padding: "24px",
    },
    modalFooter: {
      display: "flex",
      alignItems: "center",
      justifyContent: "flex-end",
      gap: "12px",
      padding: "16px 24px",
      borderTop: "1px solid #334155",
      background: "rgba(15, 23, 42, 0.6)",
    },
    formGroup: {
      display: "flex",
      flexDirection: "column",
      gap: "6px",
      marginBottom: "14px",
    },
    formLabel: {
      fontSize: "12px",
      fontWeight: "700",
      color: "#94a3b8",
      textTransform: "uppercase",
    },
    formInput: {
      padding: "9px 12px",
      background: "#0f172a",
      color: "#f8fafc",
      border: "1px solid #334155",
      borderRadius: "8px",
      fontSize: "13px",
      outline: "none",
    },
  };

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.titleSection}>
          <div style={styles.titleIconWrap}>
            <FolderKanban size={26} />
          </div>
          <div>
            <h1 style={styles.title}>
              Module Planning & Architecture
              <span style={styles.badgeLive}>CRM Blueprint</span>
            </h1>
            <div style={styles.subtitle}>
              Plan, organize and track CRM architectural roadmap and feature milestones
            </div>
          </div>
        </div>

        <div style={styles.actionGroup}>
          <button style={{ ...styles.btn, ...styles.btnPrimary }} onClick={openAdd}>
            <Plus size={15} />
            New Architecture
          </button>
          <button style={{ ...styles.btn, ...styles.btnExcel }} onClick={exportToExcel}>
            <FileSpreadsheet size={15} />
            Excel
          </button>
          <button style={{ ...styles.btn, ...styles.btnPdf }} onClick={exportToPDF}>
            <FileText size={15} />
            PDF
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div style={styles.statsGrid}>
        {STATUS_OPTIONS.map((st) => {
          const cfg = STATUS_CONFIG[st];
          return (
            <div key={st} style={styles.statCard}>
              <div>
                <div style={styles.statLabel}>{st}</div>
                <div style={{ ...styles.statValue, color: cfg.color }}>{counts[st] || 0}</div>
              </div>
              <div style={styles.statIconWrap(cfg.color, cfg.bg)}>
                <Layers size={22} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Toolbar / Filters */}
      <div style={styles.filterCard}>
        <div style={styles.filterRowTop}>
          <div style={styles.timeFilters}>
            <span style={{ fontSize: "12px", fontWeight: "700", color: "#94a3b8", marginRight: "4px" }}>
              FILTER STATUS:
            </span>
            {["All", ...STATUS_OPTIONS].map((st) => (
              <button
                key={st}
                style={styles.timePill(filterStatus === st)}
                onClick={() => setFilterStatus(st)}
              >
                {st}
              </button>
            ))}
          </div>

          <button
            style={{ ...styles.btn, ...styles.btnSecondary, padding: "6px 12px", fontSize: "12px" }}
            onClick={() => {
              setSearch("");
              setFilterStatus("All");
            }}
          >
            <RotateCcw size={13} />
            Reset
          </button>
        </div>

        <div style={styles.inputWrapper}>
          <Search size={15} style={styles.inputIcon} />
          <input
            type="text"
            placeholder="Search architecture modules by title, description, team..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={styles.input}
          />
        </div>
      </div>

      {/* Architecture Table */}
      <div style={styles.tableContainer}>
        <div style={{ overflowX: "auto" }}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>#</th>
                <th style={styles.th}>Module & Description</th>
                <th style={styles.th}>Status</th>
                <th style={styles.th}>Priority</th>
                <th style={styles.th}>Assigned To</th>
                <th style={styles.th}>Due Date</th>
                <th style={{ ...styles.th, textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ ...styles.td, textAlign: "center", padding: "60px 20px", color: "#94a3b8" }}>
                    <FolderKanban size={36} style={{ opacity: 0.3, margin: "0 auto 10px", display: "block" }} />
                    <div style={{ fontSize: "15px", fontWeight: "600", color: "#e2e8f0", marginBottom: "4px" }}>
                      No architecture items found
                    </div>
                    <div style={{ fontSize: "13px" }}>
                      Try adjusting your search query or create a new architecture module.
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((item, idx) => {
                  const stCfg = STATUS_CONFIG[item.status] || STATUS_CONFIG["Planning"];
                  const pColor = PRIORITY_COLORS[item.priority] || "#fbbf24";

                  return (
                    <tr
                      key={item.id}
                      style={styles.tr}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(30, 41, 59, 0.7)")}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                    >
                      <td style={{ ...styles.td, color: "#64748b", fontWeight: "600", width: "48px" }}>
                        {idx + 1}
                      </td>
                      <td style={{ ...styles.td, maxWidth: "380px" }}>
                        <div style={{ fontWeight: "700", color: "#f8fafc", fontSize: "14px", marginBottom: "3px" }}>
                          {item.title}
                        </div>
                        {item.description && (
                          <div style={{ fontSize: "12px", color: "#94a3b8", lineHeight: "1.45" }}>
                            {item.description}
                          </div>
                        )}
                      </td>
                      <td style={styles.td}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            padding: "3px 10px",
                            borderRadius: "9999px",
                            fontSize: "11px",
                            fontWeight: "700",
                            textTransform: "uppercase",
                            letterSpacing: "0.5px",
                            backgroundColor: stCfg.bg,
                            color: stCfg.color,
                            border: `1px solid ${stCfg.border}`,
                            whiteSpace: "nowrap",
                          }}
                        >
                          <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: stCfg.color }} />
                          {item.status}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            padding: "3px 10px",
                            borderRadius: "9999px",
                            fontSize: "11px",
                            fontWeight: "700",
                            textTransform: "uppercase",
                            backgroundColor: "rgba(255, 255, 255, 0.05)",
                            color: pColor,
                            border: `1px solid ${pColor}40`,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {item.priority}
                        </span>
                      </td>
                      <td style={styles.td}>
                        {item.assigned_to ? (
                          <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#cbd5e1" }}>
                            <User size={13} color="#60a5fa" />
                            <span>{item.assigned_to}</span>
                          </div>
                        ) : (
                          <span style={{ color: "#64748b" }}>Unassigned</span>
                        )}
                      </td>
                      <td style={styles.td}>
                        {item.due_date ? (
                          <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#fbbf24", whiteSpace: "nowrap" }}>
                            <Calendar size={13} />
                            <span>{item.due_date}</span>
                          </div>
                        ) : (
                          <span style={{ color: "#64748b" }}>-</span>
                        )}
                      </td>
                      <td style={{ ...styles.td, textAlign: "right", whiteSpace: "nowrap" }}>
                        <div style={{ display: "inline-flex", gap: "6px" }}>
                          <button
                            style={{ ...styles.actionBtn, color: "#60a5fa", borderColor: "rgba(59, 130, 246, 0.3)" }}
                            onClick={() => openEdit(item)}
                            title="Edit Architecture"
                          >
                            <Edit size={13} />
                            Edit
                          </button>
                          <button
                            style={{ ...styles.actionBtn, color: "#f87171", borderColor: "rgba(248, 113, 113, 0.3)" }}
                            onClick={() => handleDelete(item.id)}
                            title="Delete Architecture"
                          >
                            <Trash2 size={13} />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Architecture Modal */}
      {showModal && (
        <div style={styles.modalOverlay} onClick={() => setShowModal(false)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h3 style={{ margin: 0, fontSize: "17px", fontWeight: "700", color: "#f8fafc" }}>
                {editingId ? "Edit Architecture" : "New Architecture Module"}
              </h3>
              <button
                style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer" }}
                onClick={() => setShowModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div style={styles.modalBody}>
                <div style={styles.formGroup}>
                  <label style={styles.formLabel}>Title *</label>
                  <input
                    style={styles.formInput}
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. CRM Pipeline Tracking Engine"
                    required
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                  <div style={styles.formGroup}>
                    <label style={styles.formLabel}>Status</label>
                    <select
                      style={{ ...styles.formInput, cursor: "pointer" }}
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                    >
                      {STATUS_OPTIONS.map((o) => (
                        <option key={o} value={o} style={{ background: "#0f172a" }}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={styles.formGroup}>
                    <label style={styles.formLabel}>Priority</label>
                    <select
                      style={{ ...styles.formInput, cursor: "pointer" }}
                      value={form.priority}
                      onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    >
                      {PRIORITY_OPTIONS.map((o) => (
                        <option key={o} value={o} style={{ background: "#0f172a" }}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={styles.formGroup}>
                    <label style={styles.formLabel}>Assigned To</label>
                    <input
                      style={styles.formInput}
                      value={form.assigned_to}
                      onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}
                      placeholder="e.g. Engineering Lead"
                    />
                  </div>

                  <div style={styles.formGroup}>
                    <label style={styles.formLabel}>Due Date</label>
                    <input
                      style={styles.formInput}
                      type="date"
                      value={form.due_date}
                      onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                    />
                  </div>
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.formLabel}>Description</label>
                  <textarea
                    style={{ ...styles.formInput, minHeight: "80px", resize: "vertical" }}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Describe the module architecture, requirements or dependencies..."
                  />
                </div>
              </div>

              <div style={styles.modalFooter}>
                <button
                  type="button"
                  style={{ ...styles.btn, ...styles.btnSecondary }}
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" style={{ ...styles.btn, ...styles.btnPrimary }}>
                  {editingId ? "Update Architecture" : "Save Architecture"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
