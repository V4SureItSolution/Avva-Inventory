import React, { useState, useEffect, useMemo } from "react";
import api from "../utils/api";
import {
  ShieldCheck,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  Edit2,
  X,
  Check,
  Lock,
  Layers,
  Users,
  Key
} from "lucide-react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const ROLE_TEMPLATES = {
  admin: [
    "dashboard", "products", "category", "stock_in", "stock_out", "low_stock",
    "warranty", "create_bill", "bill_reports", "service_bill", "service_bills", 
    "sales_bills", "quotations", "invoices", "discount", "add_supplier", 
    "supplier_list", "payment_tracking", "employee", "user_type", "attendance", 
    "company", "enquiries", "customer_details", "usersettings"
  ],
  manager: [
    "dashboard", "products", "category", "stock_in", "stock_out", "low_stock",
    "warranty", "create_bill", "bill_reports", "service_bill", "service_bills", 
    "sales_bills", "quotations", "invoices", "discount", "add_supplier", 
    "supplier_list", "payment_tracking", "employee", "attendance", "company", 
    "enquiries", "customer_details"
  ],
  staff: [
    "dashboard", "products", "stock_in", "stock_out", "create_bill", 
    "service_bill", "service_bills", "sales_bills", "warranty"
  ],
  hr: [
    "dashboard", "employee", "user_type", "attendance", "company"
  ],
  supplier: [
    "dashboard", "supplier_list", "payment_tracking"
  ]
};

const UserSetting = () => {
  const [modules, setModules] = useState([]);
  const [userTypes, setUserTypes] = useState([]);
  const [matrix, setMatrix] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newName, setNewName] = useState("");
  const [addingUser, setAddingUser] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const moduleRes = await api.get(`/modules`);
      const moduleData = moduleRes.data.modules || [];
      setModules(moduleData);

      const utRes = await api.get(`/user-types`);
      const utData = Array.isArray(utRes.data) ? utRes.data : [];
      setUserTypes(utData);

      const initialMatrix = {};
      await Promise.all(
        utData.map(async (ut) => {
          try {
            const permRes = await api.get(`/permissions?userType=${ut.name}`);
            const fetchedPerms = Array.isArray(permRes.data) ? permRes.data : [];
            const rolePerms = {};
            const roleNameLower = ut.name.toLowerCase();

            if (fetchedPerms.length === 0 && ROLE_TEMPLATES[roleNameLower]) {
              const template = ROLE_TEMPLATES[roleNameLower];
              moduleData.forEach((mod) => {
                mod.submodules.forEach((sub) => {
                  if (template.includes(sub.id.toLowerCase())) {
                    rolePerms[`${mod.id}_${sub.id}`] = true;
                  }
                });
              });
            } else {
              fetchedPerms.forEach((p) => {
                let modId = p.module_id;
                const subId = p.submodule_id || p.id || p.submodule;
                if (!modId && subId) {
                  const foundMod = moduleData.find((m) => m.submodules && m.submodules.some((s) => s.id === subId));
                  if (foundMod) modId = foundMod.id;
                }
                if (modId && subId) {
                  rolePerms[`${modId}_${subId}`] = Boolean(p.view);
                }
              });
            }

            initialMatrix[ut.name] = rolePerms;
          } catch (err) {
            console.error(`Error fetching perms for ${ut.name}:`, err);
            initialMatrix[ut.name] = {};
          }
        })
      );

      setMatrix(initialMatrix);
      setLastUpdated(new Date());
    } catch (error) {
      console.error("Initialization error:", error);
      toast.error("Failed to load user settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  const handleCheckboxChange = (userTypeName, moduleId, submoduleId) => {
    const key = `${moduleId}_${submoduleId}`;
    setMatrix((prev) => ({
      ...prev,
      [userTypeName]: {
        ...prev[userTypeName],
        [key]: !prev[userTypeName]?.[key],
      },
    }));
  };

  const handleSaveMatrix = async () => {
    setSaving(true);
    try {
      const bulkData = {};

      userTypes.forEach((ut) => {
        const roleMatrix = matrix[ut.name] || {};
        const permissionsArray = [];

        modules.forEach((mod) => {
          mod.submodules.forEach((sub) => {
            const isView = roleMatrix[`${mod.id}_${sub.id}`] || false;
            permissionsArray.push({
              user_type: ut.name,
              module_id: mod.id,
              submodule_id: sub.id,
              view: isView,
              add: isView,
              edit: isView,
              delete: isView,
            });
          });
        });

        bulkData[ut.name] = permissionsArray;
      });

      await api.post(`/bulk-save-permissions`, bulkData);
      toast.success("Security policies updated successfully!");
    } catch (error) {
      console.error("Save error:", error);
      toast.error("Failed to update security policies");
    } finally {
      setSaving(false);
    }
  };

  const addUserType = async () => {
    if (!newName.trim()) return;
    try {
      await api.post(`/user-types`, { name: newName.trim() });
      toast.success("User type created!");
      setNewName("");
      setAddingUser(false);
      fetchInitialData();
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to create user type");
    }
  };

  const deleteUserType = async (id, name) => {
    if (name.toLowerCase() === "admin") {
      toast.error("Cannot delete admin role");
      return;
    }
    if (!window.confirm(`Delete role "${name}"? This will remove all associated permissions.`)) return;
    try {
      await api.delete(`/user-types/${id}`);
      toast.success("User type deleted");
      fetchInitialData();
    } catch (err) {
      toast.error("Failed to delete user type");
    }
  };

  const startEdit = (user) => {
    setEditingId(user.id);
    setEditName(user.name);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName("");
  };

  const updateUserType = async (id) => {
    if (!editName.trim()) return;
    try {
      await api.put(`/user-types/${id}`, { name: editName.trim() });
      toast.success("User type updated");
      setEditingId(null);
      fetchInitialData();
    } catch (err) {
      toast.error("Failed to update user type");
    }
  };

  const allSubmodules = useMemo(() => {
    const list = [];
    modules.forEach((mod) => {
      mod.submodules.forEach((sub) => {
        list.push({ ...sub, moduleId: mod.id, moduleName: mod.name });
      });
    });
    return list;
  }, [modules]);

  const activePermissionsCount = useMemo(() => {
    let count = 0;
    Object.values(matrix).forEach((roleObj) => {
      Object.values(roleObj || {}).forEach((val) => {
        if (val) count++;
      });
    });
    return count;
  }, [matrix]);

  const getAvatarColor = (name) => {
    const colors = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4"];
    const charCode = name ? name.charCodeAt(0) : 0;
    return colors[charCode % colors.length];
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
      background: "linear-gradient(135deg, rgba(99, 102, 241, 0.25), rgba(79, 70, 229, 0.15))",
      border: "1px solid rgba(99, 102, 241, 0.4)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: "#818cf8",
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
      display: "flex",
      alignItems: "center",
      gap: "8px",
    },
    badgeLive: {
      background: "rgba(99, 102, 241, 0.2)",
      color: "#818cf8",
      border: "1px solid rgba(99, 102, 241, 0.4)",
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
      padding: "9px 15px",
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
      background: "linear-gradient(135deg, #4f46e5, #4338ca)",
      color: "#ffffff",
      boxShadow: "0 4px 12px rgba(79, 70, 229, 0.35)",
    },
    btnSecondary: {
      background: "#1e293b",
      color: "#e2e8f0",
      border: "1px solid #334155",
    },
    btnAddRole: {
      background: "#1e293b",
      color: "#34d399",
      border: "1px solid rgba(52, 211, 153, 0.3)",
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
    tableContainer: {
      background: "linear-gradient(145deg, #1e293b, #0f172a)",
      borderRadius: "16px",
      border: "1px solid #334155",
      overflow: "auto",
      maxHeight: "calc(100vh - 280px)",
      boxShadow: "0 12px 30px rgba(0, 0, 0, 0.3)",
      position: "relative",
    },
    table: {
      width: "100%",
      borderCollapse: "separate",
      borderSpacing: 0,
      fontSize: "13px",
    },
    stickyHeaderCol: {
      position: "sticky",
      left: 0,
      top: 0,
      zIndex: 30,
      background: "#0a0f1d",
      borderRight: "2px solid #334155",
      borderBottom: "1px solid #334155",
      padding: "14px 20px",
      textAlign: "left",
      color: "#94a3b8",
      fontSize: "11px",
      textTransform: "uppercase",
      fontWeight: "700",
      letterSpacing: "0.5px",
    },
    thCategory: {
      background: "#0f172a",
      color: "#818cf8",
      padding: "12px 16px",
      fontWeight: "700",
      textAlign: "center",
      borderBottom: "1px solid #334155",
      borderRight: "1px solid #334155",
      position: "sticky",
      top: 0,
      zIndex: 10,
      textTransform: "uppercase",
      letterSpacing: "0.5px",
      fontSize: "11px",
    },
    thSubmodule: {
      background: "#0a0f1d",
      color: "#cbd5e1",
      padding: "10px 14px",
      fontWeight: "600",
      textAlign: "center",
      borderBottom: "1px solid #334155",
      borderRight: "1px solid #334155",
      position: "sticky",
      top: "41px",
      zIndex: 10,
      fontSize: "12px",
      whiteSpace: "nowrap",
    },
    stickyCol: {
      position: "sticky",
      left: 0,
      background: "#0f172a",
      zIndex: 20,
      borderRight: "2px solid #334155",
      borderBottom: "1px solid #1e293b",
      padding: "14px 18px",
      minWidth: "200px",
      fontWeight: "600",
      color: "#f8fafc",
      display: "flex",
      alignItems: "center",
      gap: "12px",
    },
    avatar: {
      width: "32px",
      height: "32px",
      borderRadius: "8px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: "12px",
      fontWeight: "700",
      color: "#ffffff",
      flexShrink: 0,
    },
    td: {
      padding: "12px",
      textAlign: "center",
      borderBottom: "1px solid #1e293b",
      borderRight: "1px solid #1e293b",
    },
    checkbox: {
      width: "18px",
      height: "18px",
      cursor: "pointer",
      accentColor: "#4f46e5",
    },
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={{ textAlign: "center", padding: "100px 20px", color: "#94a3b8" }}>
          <RotateCcw size={32} style={{ animation: "spin 1s linear infinite", margin: "0 auto 16px" }} />
          <p style={{ fontWeight: "600", fontSize: "15px", color: "#e2e8f0" }}>Loading Permission Matrix...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <ToastContainer position="top-right" theme="dark" />

      {/* Header */}
      <div style={styles.header}>
        <div style={styles.titleSection}>
          <div style={styles.titleIconWrap}>
            <ShieldCheck size={26} />
          </div>
          <div>
            <h1 style={styles.title}>
              User Settings & Access Control
              <span style={styles.badgeLive}>CRM Security Matrix</span>
            </h1>
            <div style={styles.subtitle}>
              <span>Configure role-based access permissions, submodules and security policies</span>
              <span>•</span>
              <span>Updated: {lastUpdated.toLocaleTimeString()}</span>
            </div>
          </div>
        </div>

        <div style={styles.actionGroup}>
          {addingUser ? (
            <div style={{ display: "flex", gap: "8px" }}>
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="New role name..."
                style={{
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #334155",
                  background: "#0f172a",
                  color: "#f8fafc",
                  outline: "none",
                  fontSize: "13px",
                }}
              />
              <button style={{ ...styles.btn, ...styles.btnPrimary }} onClick={addUserType}>
                Add
              </button>
              <button style={{ ...styles.btn, ...styles.btnSecondary }} onClick={() => setAddingUser(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <button style={{ ...styles.btn, ...styles.btnAddRole }} onClick={() => setAddingUser(true)}>
              <Plus size={15} /> Add Role
            </button>
          )}

          <button style={{ ...styles.btn, ...styles.btnSecondary }} onClick={fetchInitialData}>
            <RotateCcw size={15} /> Sync
          </button>

          <button
            style={{ ...styles.btn, ...styles.btnPrimary, opacity: saving ? 0.7 : 1 }}
            onClick={handleSaveMatrix}
            disabled={saving}
          >
            <Save size={15} /> {saving ? "Saving..." : "Save Policies"}
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <div>
            <div style={styles.statLabel}>User Roles</div>
            <div style={styles.statValue}>{userTypes.length}</div>
          </div>
          <div style={styles.statIconWrap("#818cf8", "rgba(99, 102, 241, 0.15)")}>
            <Users size={22} />
          </div>
        </div>

        <div style={styles.statCard}>
          <div>
            <div style={styles.statLabel}>System Modules</div>
            <div style={{ ...styles.statValue, color: "#60a5fa" }}>{modules.length}</div>
          </div>
          <div style={styles.statIconWrap("#60a5fa", "rgba(59, 130, 246, 0.15)")}>
            <Layers size={22} />
          </div>
        </div>

        <div style={styles.statCard}>
          <div>
            <div style={styles.statLabel}>Submodules</div>
            <div style={{ ...styles.statValue, color: "#34d399" }}>{allSubmodules.length}</div>
          </div>
          <div style={styles.statIconWrap("#34d399", "rgba(16, 185, 129, 0.15)")}>
            <Lock size={22} />
          </div>
        </div>

        <div style={styles.statCard}>
          <div>
            <div style={styles.statLabel}>Granted Access Rules</div>
            <div style={{ ...styles.statValue, color: "#fbbf24" }}>{activePermissionsCount}</div>
          </div>
          <div style={styles.statIconWrap("#fbbf24", "rgba(245, 158, 11, 0.15)")}>
            <Key size={22} />
          </div>
        </div>
      </div>

      {/* Permissions Matrix Table */}
      <div style={styles.tableContainer}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.stickyHeaderCol} rowSpan={2}>
                Organizational Roles
              </th>
              {modules.map((mod) => (
                <th key={mod.id} style={styles.thCategory} colSpan={mod.submodules.length}>
                  {mod.name}
                </th>
              ))}
            </tr>
            <tr>
              {allSubmodules.map((sub) => (
                <th key={`${sub.moduleId}_${sub.id}`} style={styles.thSubmodule}>
                  {sub.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {userTypes.map((ut) => (
              <tr key={ut.id}>
                <td style={styles.stickyCol}>
                  <div style={{ ...styles.avatar, background: getAvatarColor(ut.name) }}>
                    {ut.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div style={{ flex: 1 }}>
                    {editingId === ut.id ? (
                      <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          style={{
                            width: "90px",
                            fontSize: "12px",
                            padding: "4px 6px",
                            background: "#0f172a",
                            color: "#f8fafc",
                            border: "1px solid #334155",
                            borderRadius: "4px",
                            outline: "none",
                          }}
                        />
                        <button
                          style={{ background: "transparent", border: "none", color: "#10b981", cursor: "pointer" }}
                          onClick={() => updateUserType(ut.id)}
                        >
                          <Check size={14} />
                        </button>
                        <button
                          style={{ background: "transparent", border: "none", color: "#ef4444", cursor: "pointer" }}
                          onClick={cancelEdit}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: "13px", fontWeight: "600", textTransform: "capitalize" }}>
                          {ut.name}
                        </span>
                        {ut.name.toLowerCase() !== "admin" && (
                          <div style={{ display: "flex", gap: "4px" }}>
                            <button
                              style={{ background: "transparent", border: "none", color: "#64748b", cursor: "pointer" }}
                              onClick={() => startEdit(ut)}
                              title="Rename Role"
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              style={{ background: "transparent", border: "none", color: "#f87171", cursor: "pointer" }}
                              onClick={() => deleteUserType(ut.id, ut.name)}
                              title="Delete Role"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </td>

                {allSubmodules.map((sub) => {
                  const isChecked = !!matrix[ut.name]?.[`${sub.moduleId}_${sub.id}`];
                  return (
                    <td
                      key={`${ut.id}_${sub.moduleId}_${sub.id}`}
                      style={{
                        ...styles.td,
                        backgroundColor: isChecked ? "rgba(99, 102, 241, 0.05)" : "transparent",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleCheckboxChange(ut.name, sub.moduleId, sub.id)}
                        style={styles.checkbox}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UserSetting;
