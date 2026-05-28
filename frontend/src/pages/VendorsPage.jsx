import { useEffect, useState } from "react";
import { LayoutGrid } from "lucide-react";
import VendorComplianceCard from "../components/VendorComplianceCard";
import { fetchVendorDetail, fetchVendors } from "../api/client";
import { buildComplianceItems } from "../lib/compliance";

export default function VendorsPage() {
  const [vendors, setVendors] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);

  const openVendor = async (id) => {
    setDetailLoading(true);
    const details = await fetchVendorDetail(id);
    setSelected(details);
    setDetailLoading(false);
  };

  useEffect(() => {
    fetchVendors().then(async (data) => {
      setVendors(data);
      setLoading(false);
      if (data.length) {
        await openVendor(data[0].id);
      }
    });
  }, []);

  const complianceItems = selected ? buildComplianceItems(selected.documents) : [];

  return (
    <div className="w-full space-y-8">
      <div className="hero-split grid min-h-[22rem] w-full lg:min-h-[26rem] lg:grid-cols-2">
        <div className="flex flex-col justify-center p-8 lg:p-12 xl:p-14">
          <span className="badge-soon mb-4 w-fit">Vendor Management</span>
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200">
            <LayoutGrid className="h-6 w-6 text-agave-navy" strokeWidth={1.5} />
          </div>
          <h2 className="text-3xl font-semibold tracking-tight text-agave-navy xl:text-4xl">Compliance by vendor</h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
            Automatically pull critical vendor documents from your inbox. Reconcile monthly statements and flag expired
            docs using AI.
          </p>
        </div>

        <div className="relative flex min-h-[22rem] items-center bg-agave-navy p-8 lg:min-h-[26rem] lg:p-12 xl:p-14">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_50%,rgba(61,220,132,0.12),transparent_55%)]" />
          {loading || detailLoading ? (
            <div className="relative z-10 flex w-full gap-8">
              <div className="flex-1 space-y-3">
                <div className="skeleton h-16 w-full bg-white/20" />
                <div className="skeleton h-16 w-full bg-white/20" />
                <div className="skeleton h-16 w-full bg-white/20" />
              </div>
              <div className="skeleton h-48 w-48 shrink-0 rounded-full bg-white/20" />
            </div>
          ) : selected ? (
            <div className="relative z-10 w-full">
              <VendorComplianceCard vendorName={selected.name.toUpperCase()} items={complianceItems} />
            </div>
          ) : (
            <div className="relative z-10 w-full opacity-60">
              <VendorComplianceCard
                vendorName="SELECT A VENDOR"
                items={[
                  { key: "lien", label: "Lien Waiver", status: "action", subtitle: "Action Required", highlight: true },
                  {
                    key: "coi",
                    label: "Certificate of Insurance",
                    status: "action",
                    subtitle: "Action Required",
                    highlight: true,
                  },
                  { key: "w9", label: "W-9", status: "action", subtitle: "Action Required", highlight: true },
                ]}
              />
            </div>
          )}
        </div>
      </div>

      <div className="grid w-full gap-6 xl:grid-cols-12">
        <div className="card p-5 xl:col-span-4">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">All vendors</h3>
          {loading && [1, 2, 3].map((i) => <div key={i} className="skeleton mb-2 h-16 w-full" />)}
          <div className="max-h-[32rem] space-y-2 overflow-y-auto">
            {vendors.map((v) => (
              <button
                key={v.id}
                onClick={() => openVendor(v.id)}
                className={`w-full rounded-xl border p-4 text-left transition ${
                  selected?.id === v.id
                    ? "border-agave-navy bg-agave-navy text-white"
                    : "border-slate-200 hover:border-agave-navy/30 hover:bg-agave-cream"
                }`}
              >
                <p className="text-base font-medium">{v.name}</p>
                <p className={`mt-1 text-sm ${selected?.id === v.id ? "text-slate-300" : "text-slate-500"}`}>
                  {v.documents} documents
                </p>
              </button>
            ))}
            {!loading && !vendors.length && (
              <p className="text-sm text-slate-500">No vendors yet. Sync Gmail or upload documents.</p>
            )}
          </div>
        </div>

        <div className="card min-h-[24rem] p-6 xl:col-span-8 xl:p-8">
          {(loading || detailLoading) && (
            <div className="space-y-3">
              <div className="skeleton h-4 w-40" />
              <div className="skeleton h-20 w-full" />
              <div className="skeleton h-20 w-full" />
            </div>
          )}
          {!loading && !detailLoading && !selected && (
            <p className="text-sm text-slate-500">Select a vendor to view compliance status and timeline.</p>
          )}
          {!loading && !detailLoading && selected && (
            <>
              <div className="mb-6">
                <p className="text-sm font-semibold uppercase tracking-widest text-slate-400">{selected.name}</p>
                <p className="mt-1 text-base text-slate-500">{selected.email || "No email on file"}</p>
              </div>
              <h4 className="mb-4 text-base font-semibold text-agave-navy">Document timeline</h4>
              <div className="space-y-3">
                {selected.documents.map((d) => (
                  <div key={d.id} className="rounded-xl border border-slate-100 bg-agave-cream/50 p-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-base font-medium text-agave-navy">{d.type}</p>
                      <span
                        className={
                          d.flags?.some((f) => !f.resolved)
                            ? "chip-danger"
                            : d.expirationDate && new Date(d.expirationDate) < new Date()
                              ? "chip-danger"
                              : "chip-ok"
                        }
                      >
                        {d.flags?.some((f) => !f.resolved)
                          ? "Action required"
                          : d.expirationDate && new Date(d.expirationDate) < new Date()
                            ? "Expired"
                            : "On file"}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">{d.summary || "No summary"}</p>
                    <p className="mt-2 text-xs text-slate-400">{new Date(d.createdAt).toLocaleString()}</p>
                  </div>
                ))}
                {!selected.documents.length && (
                  <p className="text-sm text-slate-500">No documents for this vendor yet.</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
