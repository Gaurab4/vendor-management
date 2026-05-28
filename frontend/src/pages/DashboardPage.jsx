import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, RefreshCw } from "lucide-react";
import VendorComplianceCard from "../components/VendorComplianceCard";
import { fetchMetrics, fetchVendorDetail, fetchVendors, getGmailOAuthUrl, syncGmail } from "../api/client";
import { buildComplianceItems } from "../lib/compliance";
import { notifyError, notifySuccess } from "../lib/toast";

const empty = {
  total_vendors: 0,
  total_documents: 0,
  expiring_soon: 0,
  expired_docs: 0,
  recent_documents: [],
};

const SELECTED_VENDOR_KEY = "dashboard_selected_vendor_id";

export default function DashboardPage() {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState(empty);
  const [vendors, setVendors] = useState([]);
  const [selectedVendorId, setSelectedVendorId] = useState("");
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [vendorLoading, setVendorLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const loadVendorDetail = async (vendorId) => {
    if (!vendorId) {
      setSelectedVendor(null);
      return;
    }
    setVendorLoading(true);
    try {
      const detail = await fetchVendorDetail(vendorId);
      setSelectedVendor(detail);
      sessionStorage.setItem(SELECTED_VENDOR_KEY, vendorId);
    } finally {
      setVendorLoading(false);
    }
  };

  const load = async () => {
    setLoading(true);
    const [metricsData, vendorList] = await Promise.all([fetchMetrics(), fetchVendors()]);
    setMetrics(metricsData);
    setVendors(vendorList);

    const savedId = sessionStorage.getItem(SELECTED_VENDOR_KEY);
    const initialId = vendorList.find((v) => v.id === savedId)?.id || vendorList[0]?.id || "";

    setSelectedVendorId(initialId);
    setLoading(false);

    if (initialId) {
      await loadVendorDetail(initialId);
    } else {
      setSelectedVendor(null);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onVendorChange = async (vendorId) => {
    setSelectedVendorId(vendorId);
    await loadVendorDetail(vendorId);
  };

  const runSync = async () => {
    setSyncing(true);
    try {
      await syncGmail();
      await load();
      notifySuccess("Gmail sync completed");
    } catch (err) {
      const detail = err?.response?.data?.detail;
      if (typeof detail === "string" && detail.length < 200) {
        notifyError(detail);
      } else if (err?.response?.status === 400) {
        notifyError("Gmail not connected. Connect Gmail first.");
      } else {
        notifyError("Gmail sync failed. Try again in a minute.");
      }
    } finally {
      setSyncing(false);
    }
  };

  const connectGmail = async () => {
    const response = await getGmailOAuthUrl();
    window.open(response.auth_url, "_blank", "width=520,height=720");
  };

  const cards = [
    { label: "Total Vendors", value: metrics.total_vendors, hint: "Open vendor list", to: "/vendors" },
    { label: "Total Documents", value: metrics.total_documents, hint: "Open all docs", to: "/documents" },
    { label: "Expiring Soon", value: metrics.expiring_soon, hint: "Filter expiring docs", to: "/documents?status=expiring" },
    { label: "Expired", value: metrics.expired_docs, hint: "Filter expired docs", to: "/documents?status=expired", danger: true },
  ];

  const complianceItems = selectedVendor ? buildComplianceItems(selectedVendor.documents) : [];
  const vendorRecentDocs = selectedVendor
    ? metrics.recent_documents.filter((doc) => doc.vendor?.toLowerCase() === selectedVendor.name.toLowerCase())
    : metrics.recent_documents;

  return (
    <div className="w-full space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-agave-navy">Operations overview</h2>
          <p className="mt-1 text-sm text-slate-500">Vendor compliance pulled from your inbox</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-outline flex items-center gap-2 px-5 py-2.5" onClick={connectGmail}>
            <Mail className="h-4 w-4" />
            Connect Gmail
          </button>
          <button type="button" className="btn-primary flex items-center gap-2 px-5 py-2.5" onClick={runSync} disabled={syncing}>
            <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Syncing…" : "Sync Gmail"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {cards.map((c) => (
          <button
            type="button"
            key={c.label}
            className="card card-interactive card-animated p-6 text-left"
            onClick={() => navigate(c.to)}
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{c.label}</p>
            <p className={`mt-3 text-4xl font-semibold ${c.danger && c.value > 0 ? "text-orange-600" : "text-agave-navy"}`}>
              {loading ? "—" : c.value}
            </p>
            <p className="mt-2 text-sm text-slate-400">{c.hint}</p>
          </button>
        ))}
      </div>

      {vendors.length > 0 && (
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Select vendor</p>
          <div className="flex flex-wrap gap-3">
            {vendors.map((v) => (
              <VendorTab
                key={v.id}
                vendorId={v.id}
                name={v.name}
                selected={v.id === selectedVendorId}
                onSelect={() => onVendorChange(v.id)}
              />
            ))}
          </div>
        </div>
      )}

      <div className="grid min-h-[28rem] gap-6 xl:grid-cols-5">
        <div className="relative overflow-hidden rounded-2xl bg-agave-navy p-8 shadow-panel xl:col-span-3 xl:p-10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(61,220,132,0.18),transparent_45%)]" />
          <div className="relative z-10 mb-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Vendor compliance</p>
            {vendors.length > 0 && (
              <select
                className="min-w-[220px] rounded-lg border border-white/20 bg-white/10 px-4 py-2.5 text-sm text-white focus:border-agave-green focus:outline-none focus:ring-1 focus:ring-agave-green"
                value={selectedVendorId}
                onChange={(e) => onVendorChange(e.target.value)}
                disabled={loading || vendorLoading}
              >
                {vendors.map((v) => (
                  <option key={v.id} value={v.id} className="text-agave-navy">
                    {v.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {loading || vendorLoading ? (
            <div className="relative z-10 flex gap-8">
              <div className="flex-1 space-y-3">
                <div className="skeleton h-16 w-full bg-white/20" />
                <div className="skeleton h-16 w-full bg-white/20" />
                <div className="skeleton h-16 w-full bg-white/20" />
              </div>
              <div className="skeleton h-48 w-48 shrink-0 rounded-full bg-white/20" />
            </div>
          ) : selectedVendor ? (
            <div className="relative z-10">
              <VendorComplianceCard vendorName={selectedVendor.name.toUpperCase()} items={complianceItems} />
              <button
                type="button"
                className="mt-6 text-sm text-slate-300 transition hover:text-white"
                onClick={() => navigate("/vendors")}
              >
                Open full vendor profile →
              </button>
            </div>
          ) : (
            <p className="relative z-10 text-base text-slate-400">Sync or upload documents to see compliance cards.</p>
          )}
        </div>

        <div className="card card-animated flex flex-col p-6 xl:col-span-2 xl:p-8">
          <h3 className="text-lg font-semibold text-agave-navy">
            {selectedVendor ? `${selectedVendor.name} documents` : "Recently uploaded"}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {selectedVendor ? "Latest files for selected vendor" : "Across all vendors"}
          </p>
          <div className="mt-5 flex-1 space-y-3 overflow-y-auto">
            {loading || vendorLoading
              ? [1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-20 w-full" />)
              : vendorRecentDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-agave-cream/70 px-5 py-4"
                  >
                    <div>
                      <p className="text-base font-medium text-agave-navy">{doc.type}</p>
                      <p className="mt-0.5 text-sm text-slate-500">{doc.vendor || "Unknown vendor"}</p>
                    </div>
                    <span
                      className={
                        doc.status === "expired" ? "chip-danger" : doc.status === "expiring" ? "chip-warn" : "chip-ok"
                      }
                    >
                      {doc.status}
                    </span>
                  </div>
                ))}
            {!loading && !vendorLoading && !vendorRecentDocs.length && (
              <p className="text-sm text-slate-500">No documents for this vendor yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function VendorTab({ vendorId, name, selected, onSelect }) {
  const [actionCount, setActionCount] = useState(null);

  useEffect(() => {
    fetchVendorDetail(vendorId).then((d) => {
      const items = buildComplianceItems(d.documents);
      setActionCount(items.filter((i) => i.status === "action").length);
    });
  }, [vendorId]);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`card-interactive rounded-xl border px-5 py-4 text-left transition ${
        selected
          ? "border-agave-navy bg-agave-navy text-white shadow-md"
          : "border-slate-200 bg-white text-agave-navy hover:border-agave-navy/30"
      }`}
    >
      <p className={`text-sm font-semibold uppercase tracking-wide ${selected ? "text-slate-300" : "text-slate-400"}`}>
        {name}
      </p>
      {actionCount === null ? (
        <div className={`skeleton mt-2 h-4 w-28 ${selected ? "bg-white/20" : ""}`} />
      ) : (
        <p className={`mt-2 text-sm font-medium ${actionCount ? "text-orange-500" : "text-agave-green"}`}>
          {actionCount ? `${actionCount} action required` : "All compliant"}
        </p>
      )}
    </button>
  );
}
