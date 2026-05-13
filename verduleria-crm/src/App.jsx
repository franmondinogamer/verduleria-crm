import { useState, useEffect } from "react";

const KEYS = { clients: "crm:clients", sales: "crm:sales" };

function load(key) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch { return null; }
}
function save(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

const today = () => new Date().toISOString().slice(0, 10);
const fmt = (d) => d ? new Date(d + "T12:00:00").toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—";
function daysSince(dateStr) {
  if (!dateStr) return null;
  return Math.floor((Date.now() - new Date(dateStr + "T12:00:00").getTime()) / 86400000);
}
function nextContactDue(client, sales) {
  const cs = sales.filter((s) => s.clientId === client.id);
  if (!cs.length) return true;
  const last = cs.sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  return daysSince(last.date) >= (client.frequency === "semanal" ? 6 : 13);
}
function lastSale(clientId, sales) {
  const cs = sales.filter((s) => s.clientId === clientId);
  return cs.length ? cs.sort((a, b) => (a.date < b.date ? 1 : -1))[0] : null;
}

const PRODUCTS = ["Bolsón chico ($16.000)", "Bolsón grande ($26.000)", "Bandejita", "Cajón", "Fruta / Palta", "Otro"];
const TIPOS = ["Consumidor final", "Carnicería", "Bar / Restaurante", "Otro"];
const FREQS = ["semanal", "quincenal"];
const badgeMap = { semanal: { bg: "#dcfce7", color: "#166534", label: "Semanal" }, quincenal: { bg: "#fef9c3", color: "#854d0e", label: "Quincenal" } };
const tipoMap = { "Consumidor final": { bg: "#ede9fe", color: "#5b21b6" }, "Carnicería": { bg: "#fee2e2", color: "#991b1b" }, "Bar / Restaurante": { bg: "#dbeafe", color: "#1e40af" }, "Otro": { bg: "#f3f4f6", color: "#374151" } };

const inputStyle = { width: "100%", padding: "10px 12px", border: "1.5px solid #e5e5e5", borderRadius: 10, fontSize: 14, outline: "none", boxSizing: "border-box", fontFamily: "inherit", background: "#fafafa" };

function Badge({ text, style }) {
  return <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 20, ...style }}>{text}</span>;
}
function Btn({ children, onClick, variant = "primary", small, style = {}, disabled }) {
  const v = { primary: { background: "#16a34a", color: "#fff" }, danger: { background: "#fee2e2", color: "#991b1b" }, ghost: { background: "#f5f5f5", color: "#444" }, accent: { background: "#1d4ed8", color: "#fff" } };
  return <button onClick={disabled ? undefined : onClick} style={{ border: "none", borderRadius: 10, cursor: disabled ? "not-allowed" : "pointer", fontWeight: 700, fontFamily: "inherit", padding: small ? "7px 14px" : "12px 20px", fontSize: small ? 13 : 14, opacity: disabled ? 0.5 : 1, ...v[variant], ...style }}>{children}</button>;
}
function Field({ label, children }) {
  return <div style={{ marginBottom: 16 }}><label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#555", marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 }}>{label}</label>{children}</div>;
}
function Modal({ title, onClose, children }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "#fff", borderRadius: 16, width: "100%", maxWidth: 480, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.25)" }}>
        <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid #f0f0f0", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: "#fff" }}>
          <span style={{ fontWeight: 700, fontSize: 17 }}>{title}</span>
          <button onClick={onClose} style={{ border: "none", background: "#f5f5f5", borderRadius: "50%", width: 32, height: 32, cursor: "pointer", fontSize: 18 }}>×</button>
        </div>
        <div style={{ padding: "20px 24px 24px" }}>{children}</div>
      </div>
    </div>
  );
}
function ClientForm({ initial, onSave, onClose }) {
  const [form, setForm] = useState(initial || { name: "", phone: "", tipo: "Consumidor final", frequency: "quincenal", notes: "" });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <div>
      <Field label="Nombre"><input style={inputStyle} value={form.name} onChange={set("name")} placeholder="Nombre del cliente" /></Field>
      <Field label="WhatsApp"><input style={inputStyle} value={form.phone} onChange={set("phone")} placeholder="Ej: 1122334455" type="tel" /></Field>
      <Field label="Tipo"><select style={inputStyle} value={form.tipo} onChange={set("tipo")}>{TIPOS.map(t => <option key={t}>{t}</option>)}</select></Field>
      <Field label="Frecuencia"><select style={inputStyle} value={form.frequency} onChange={set("frequency")}>{FREQS.map(f => <option key={f}>{f}</option>)}</select></Field>
      <Field label="Notas"><textarea style={{ ...inputStyle, minHeight: 72, resize: "vertical" }} value={form.notes} onChange={set("notes")} placeholder="Ej: le gustan las paltas..." /></Field>
      <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
        <Btn onClick={() => form.name && onSave(form)} style={{ flex: 1 }}>Guardar</Btn>
        <Btn onClick={onClose} variant="ghost">Cancelar</Btn>
      </div>
    </div>
  );
}
function SaleForm({ clients, onSave, onClose }) {
  const [form, setForm] = useState({ clientId: clients[0]?.id || "", product: PRODUCTS[0], date: today(), amount: "", notes: "" });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <div>
      <Field label="Cliente"><select style={inputStyle} value={form.clientId} onChange={set("clientId")}>{clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
      <Field label="Producto"><select style={inputStyle} value={form.product} onChange={set("product")}>{PRODUCTS.map(p => <option key={p}>{p}</option>)}</select></Field>
      <Field label="Fecha"><input style={inputStyle} type="date" value={form.date} onChange={set("date")} /></Field>
      <Field label="Monto ($)"><input style={inputStyle} type="number" value={form.amount} onChange={set("amount")} placeholder="Ej: 16000" /></Field>
      <Field label="Notas"><input style={inputStyle} value={form.notes} onChange={set("notes")} placeholder="Opcional" /></Field>
      <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
        <Btn onClick={() => form.clientId && onSave(form)} style={{ flex: 1 }}>Registrar venta</Btn>
        <Btn onClick={onClose} variant="ghost">Cancelar</Btn>
      </div>
    </div>
  );
}

export default function App() {
  const [clients, setClients] = useState([]);
  const [sales, setSales] = useState([]);
  const [tab, setTab] = useState("alertas");
  const [modal, setModal] = useState(null);
  const [editClient, setEditClient] = useState(null);
  const [search, setSearch] = useState("");
  const [selectedClient, setSelectedClient] = useState(null);

  useEffect(() => {
    const c = load(KEYS.clients); const s = load(KEYS.sales);
    if (c) setClients(c); if (s) setSales(s);
  }, []);
  useEffect(() => { save(KEYS.clients, clients); }, [clients]);
  useEffect(() => { save(KEYS.sales, sales); }, [sales]);

  const addClient = (f) => { setClients(cs => [...cs, { ...f, id: Date.now().toString() }]); setModal(null); };
  const updateClient = (f) => { setClients(cs => cs.map(c => c.id === editClient.id ? { ...editClient, ...f } : c)); setEditClient(null); setModal(null); };
  const deleteClient = (id) => { setClients(cs => cs.filter(c => c.id !== id)); setSales(ss => ss.filter(s => s.clientId !== id)); setSelectedClient(null); };
  const addSale = (f) => { setSales(ss => [...ss, { ...f, id: Date.now().toString() }]); setModal(null); };

  const alertas = clients.filter(c => nextContactDue(c, sales));
  const filtered = clients.filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || c.phone?.includes(search));
  const totalVentas = sales.reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const monthTotal = sales.filter(s => s.date?.slice(0, 7) === today().slice(0, 7)).reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const clientSales = selectedClient ? sales.filter(s => s.clientId === selectedClient.id).sort((a, b) => b.date?.localeCompare(a.date)) : [];
  const waLink = (c) => c.phone ? `https://wa.me/549${c.phone.replace(/\D/g, "")}?text=Hola%20${encodeURIComponent(c.name)}!%20%C2%BFComo%20andas?%20Esta%20semana%20tenemos%20verdura%20fresca%20%F0%9F%A5%A6` : null;

  return (
    <div style={{ fontFamily: "'Nunito', system-ui, sans-serif", background: "#f7f8fa", minHeight: "100vh", maxWidth: 700, margin: "0 auto" }}>
      <div style={{ background: "linear-gradient(135deg, #16a34a 0%, #15803d 100%)", padding: "28px 24px 20px", color: "#fff" }}>
        <div style={{ fontSize: 22, fontWeight: 800 }}>🥦 Mi Verdulería CRM</div>
        <div style={{ fontSize: 13, opacity: 0.85, marginTop: 2 }}>Gestión de clientes y ventas</div>
        <div style={{ display: "flex", gap: 16, marginTop: 18 }}>
          {[{ label: "Clientes", val: clients.length }, { label: "Este mes", val: `$${monthTotal.toLocaleString("es-AR")}` }, { label: "Avisar hoy", val: alertas.length, alert: alertas.length > 0 }].map(s => (
            <div key={s.label} style={{ background: "rgba(255,255,255,0.18)", borderRadius: 12, padding: "10px 16px", flex: 1, textAlign: "center" }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: s.alert ? "#fde047" : "#fff" }}>{s.val}</div>
              <div style={{ fontSize: 11, opacity: 0.8, marginTop: 1 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", background: "#fff", borderBottom: "1px solid #ececec", padding: "0 8px" }}>
        {[{ key: "alertas", label: "🔔 Avisar" }, { key: "clientes", label: "👥 Clientes" }, { key: "ventas", label: "💰 Ventas" }].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} style={{ flex: 1, padding: "14px 4px", border: "none", background: "none", cursor: "pointer", fontSize: 13, fontWeight: tab === t.key ? 800 : 500, color: tab === t.key ? "#16a34a" : "#888", borderBottom: tab === t.key ? "2.5px solid #16a34a" : "2.5px solid transparent", fontFamily: "inherit" }}>{t.label}</button>
        ))}
      </div>

      <div style={{ padding: 16 }}>
        {tab === "alertas" && (
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>{alertas.length === 0 ? "✅ Estás al día con todos los clientes" : `${alertas.length} cliente${alertas.length > 1 ? "s" : ""} para contactar`}</div>
            {alertas.length === 0 && <div style={{ background: "#f0fdf4", border: "1.5px solid #bbf7d0", borderRadius: 14, padding: 20, textAlign: "center", color: "#166534", fontSize: 14 }}>No tenés clientes pendientes. ¡Buen trabajo!</div>}
            {alertas.map(c => {
              const ls = lastSale(c.id, sales); const days = ls ? daysSince(ls.date) : null; const wa = waLink(c);
              return (
                <div key={c.id} style={{ background: "#fff", borderRadius: 14, padding: 16, marginBottom: 12, boxShadow: "0 1px 6px rgba(0,0,0,0.07)", borderLeft: "4px solid #f59e0b" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 800, fontSize: 15 }}>{c.name}</div>
                      <div style={{ fontSize: 12, color: "#888", marginTop: 3 }}>{ls ? `Última: ${fmt(ls.date)} · hace ${days} días · ${ls.product}` : "Sin compras registradas"}</div>
                      <div style={{ marginTop: 6, display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <Badge text={badgeMap[c.frequency]?.label} style={{ background: badgeMap[c.frequency]?.bg, color: badgeMap[c.frequency]?.color }} />
                        <Badge text={c.tipo} style={{ background: tipoMap[c.tipo]?.bg, color: tipoMap[c.tipo]?.color }} />
                      </div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      {wa && <a href={wa} target="_blank" rel="noreferrer"><Btn small>📱 WhatsApp</Btn></a>}
                      <Btn small variant="ghost" onClick={() => setModal("new-sale")}>+ Venta</Btn>
                    </div>
                  </div>
                  {c.notes && <div style={{ marginTop: 8, fontSize: 12, color: "#666", background: "#fafafa", borderRadius: 8, padding: "6px 10px" }}>📝 {c.notes}</div>}
                </div>
              );
            })}
          </div>
        )}

        {tab === "clientes" && (
          <div>
            <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
              <input style={{ ...inputStyle, flex: 1 }} placeholder="Buscar..." value={search} onChange={e => setSearch(e.target.value)} />
              <Btn onClick={() => setModal("new-client")}>+ Cliente</Btn>
            </div>
            {filtered.length === 0 && <div style={{ textAlign: "center", color: "#999", padding: 40, fontSize: 14 }}>{clients.length === 0 ? "¡Agregá tu primer cliente!" : "No encontramos ese cliente."}</div>}
            {filtered.map(c => {
              const ls = lastSale(c.id, sales); const due = nextContactDue(c, sales);
              return (
                <div key={c.id} onClick={() => setSelectedClient(c)} style={{ background: "#fff", borderRadius: 14, padding: 16, marginBottom: 10, boxShadow: "0 1px 6px rgba(0,0,0,0.06)", cursor: "pointer", borderLeft: due ? "4px solid #f59e0b" : "4px solid #e5e5e5" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 15 }}>{c.name}</div>
                      <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>{c.phone ? `📱 ${c.phone}` : "Sin teléfono"} · {ls ? `Última: ${fmt(ls.date)}` : "Sin compras"}</div>
                      <div style={{ marginTop: 6, display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <Badge text={badgeMap[c.frequency]?.label} style={{ background: badgeMap[c.frequency]?.bg, color: badgeMap[c.frequency]?.color }} />
                        <Badge text={c.tipo} style={{ background: tipoMap[c.tipo]?.bg, color: tipoMap[c.tipo]?.color }} />
                        {due && <Badge text="⚠ Contactar" style={{ background: "#fef9c3", color: "#854d0e" }} />}
                      </div>
                    </div>
                    <span style={{ color: "#ccc", fontSize: 20 }}>›</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === "ventas" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 15 }}>Historial de ventas</div>
                <div style={{ fontSize: 12, color: "#888" }}>Total acumulado: ${totalVentas.toLocaleString("es-AR")}</div>
              </div>
              <Btn onClick={() => setModal("new-sale")} disabled={clients.length === 0}>+ Venta</Btn>
            </div>
            {sales.length === 0 && <div style={{ textAlign: "center", color: "#999", padding: 40, fontSize: 14 }}>No hay ventas registradas todavía.</div>}
            {[...sales].sort((a, b) => b.date?.localeCompare(a.date)).map(s => {
              const c = clients.find(x => x.id === s.clientId);
              return (
                <div key={s.id} style={{ background: "#fff", borderRadius: 12, padding: "12px 16px", marginBottom: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{c?.name || "—"}</div>
                    <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>{s.product} · {fmt(s.date)}</div>
                    {s.notes && <div style={{ fontSize: 12, color: "#aaa", marginTop: 2 }}>{s.notes}</div>}
                  </div>
                  {s.amount ? <div style={{ fontWeight: 800, color: "#16a34a", fontSize: 15 }}>${Number(s.amount).toLocaleString("es-AR")}</div> : null}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {tab !== "alertas" && (
        <button onClick={() => setModal(tab === "clientes" ? "new-client" : "new-sale")} style={{ position: "fixed", bottom: 24, right: 24, width: 56, height: 56, borderRadius: "50%", background: "#16a34a", color: "#fff", border: "none", fontSize: 28, cursor: "pointer", boxShadow: "0 4px 20px rgba(22,163,74,0.4)", zIndex: 50 }}>+</button>
      )}

      {modal === "new-client" && <Modal title="Nuevo cliente" onClose={() => setModal(null)}><ClientForm onSave={addClient} onClose={() => setModal(null)} /></Modal>}
      {modal === "new-sale" && <Modal title="Registrar venta" onClose={() => setModal(null)}>{clients.length === 0 ? <div style={{ color: "#888", textAlign: "center", padding: 20 }}>Primero agregá un cliente.</div> : <SaleForm clients={clients} onSave={addSale} onClose={() => setModal(null)} />}</Modal>}
      {editClient && <Modal title="Editar cliente" onClose={() => { setEditClient(null); setModal(null); }}><ClientForm initial={editClient} onSave={updateClient} onClose={() => { setEditClient(null); setModal(null); }} /></Modal>}

      {selectedClient && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 100, display: "flex", alignItems: "flex-end" }}>
          <div style={{ background: "#fff", width: "100%", maxHeight: "85vh", borderRadius: "20px 20px 0 0", overflowY: "auto", paddingBottom: 32 }}>
            <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid #f0f0f0", position: "sticky", top: 0, background: "#fff" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div><div style={{ fontWeight: 800, fontSize: 18 }}>{selectedClient.name}</div><div style={{ fontSize: 13, color: "#888" }}>{selectedClient.phone}</div></div>
                <button onClick={() => setSelectedClient(null)} style={{ border: "none", background: "#f5f5f5", borderRadius: "50%", width: 32, height: 32, cursor: "pointer", fontSize: 18 }}>×</button>
              </div>
              <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
                <Badge text={badgeMap[selectedClient.frequency]?.label} style={{ background: badgeMap[selectedClient.frequency]?.bg, color: badgeMap[selectedClient.frequency]?.color }} />
                <Badge text={selectedClient.tipo} style={{ background: tipoMap[selectedClient.tipo]?.bg, color: tipoMap[selectedClient.tipo]?.color }} />
              </div>
            </div>
            <div style={{ padding: "16px 24px" }}>
              {selectedClient.notes && <div style={{ background: "#fafafa", borderRadius: 10, padding: 12, marginBottom: 16, fontSize: 13, color: "#555" }}>📝 {selectedClient.notes}</div>}
              <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
                {selectedClient.phone && <a href={waLink(selectedClient)} target="_blank" rel="noreferrer"><Btn small>📱 WhatsApp</Btn></a>}
                <Btn small variant="ghost" onClick={() => { setEditClient(selectedClient); setModal("edit-client"); setSelectedClient(null); }}>✏️ Editar</Btn>
                <Btn small variant="accent" onClick={() => { setModal("new-sale"); setSelectedClient(null); }}>+ Venta</Btn>
                <Btn small variant="danger" onClick={() => { if (window.confirm("¿Eliminar este cliente?")) deleteClient(selectedClient.id); }}>🗑 Eliminar</Btn>
              </div>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 10 }}>Historial de compras</div>
              {clientSales.length === 0 ? <div style={{ color: "#aaa", fontSize: 13 }}>Sin compras registradas.</div> : clientSales.map(s => (
                <div key={s.id} style={{ background: "#f9f9f9", borderRadius: 10, padding: "10px 14px", marginBottom: 8, display: "flex", justifyContent: "space-between" }}>
                  <div><div style={{ fontWeight: 600, fontSize: 13 }}>{s.product}</div><div style={{ fontSize: 11, color: "#aaa" }}>{fmt(s.date)}{s.notes ? ` · ${s.notes}` : ""}</div></div>
                  {s.amount ? <div style={{ fontWeight: 700, color: "#16a34a", fontSize: 13 }}>${Number(s.amount).toLocaleString("es-AR")}</div> : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
