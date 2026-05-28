import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import DocumentPreviewModal from "../components/DocumentPreviewModal";
import UploadDropzone from "../components/UploadDropzone";
import { fetchDocuments, uploadDocument } from "../api/client";
import { notifyError, notifySuccess } from "../lib/toast";

export default function DocumentsPage() {
  const [searchParams] = useSearchParams();
  const [rows, setRows] = useState([]);
  const [typeFilter, setTypeFilter] = useState(searchParams.get("type") || "");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "");
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setTypeFilter(searchParams.get("type") || "");
    setStatusFilter(searchParams.get("status") || "");
  }, [searchParams]);

  const load = async () => {
    setLoading(true);
    const data = await fetchDocuments();
    setRows(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    return rows.filter((r) => (!typeFilter || r.type === typeFilter) && (!statusFilter || r.status === statusFilter));
  }, [rows, typeFilter, statusFilter]);

  const upload = async (file, vendorName) => {
    try {
      await uploadDocument(file, vendorName);
      notifySuccess("Document uploaded and processed");
      load();
    } catch (err) {
      const detail = err?.response?.data?.detail;
      notifyError(typeof detail === "string" ? detail : "Upload failed. Check backend logs and try again.");
    }
  };

  const inputClass =
    "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-agave-navy focus:border-agave-navy focus:outline-none focus:ring-1 focus:ring-agave-navy";

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-agave-navy">Documents</h2>
        <p className="text-sm text-slate-500">All vendor files extracted from email and uploads</p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card overflow-hidden lg:col-span-2">
          <div className="border-b border-slate-100 bg-agave-cream/50 px-4 py-3">
            <div className="flex flex-wrap gap-2">
              <select className={inputClass} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                <option value="">All types</option>
                <option>Certificate of Insurance</option>
                <option>W9</option>
                <option>Invoice</option>
                <option>Vendor Statement</option>
                <option>Lien Waiver</option>
                <option>Safety Certificate</option>
                <option>Unknown</option>
              </select>
              <select className={inputClass} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All status</option>
                <option value="active">Active</option>
                <option value="expiring">Expiring</option>
                <option value="expired">Expired</option>
              </select>
            </div>
          </div>
          <div className="overflow-auto p-4">
            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="skeleton h-10 w-full" />
                ))}
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                    <th className="pb-3">Vendor</th>
                    <th className="pb-3">Type</th>
                    <th className="pb-3">Expiration</th>
                    <th className="pb-3">Confidence</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((d) => (
                    <tr key={d.id} className="table-row cursor-pointer" onClick={() => setSelectedDoc(d)}>
                      <td className="py-3 font-medium text-agave-navy">{d.vendor}</td>
                      <td className="py-3 text-slate-600">{d.type}</td>
                      <td className="py-3 text-slate-600">
                        {d.expiration ? new Date(d.expiration).toLocaleDateString() : "—"}
                      </td>
                      <td className="py-3 text-slate-600">
                        {d.confidence ? `${Math.round(d.confidence * 100)}%` : "—"}
                      </td>
                      <td className="py-3">
                        <span
                          className={
                            d.status === "expired"
                              ? "chip-danger"
                              : d.status === "expiring"
                                ? "chip-warn"
                                : "chip-ok"
                          }
                        >
                          {d.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {!filtered.length && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        No documents match these filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
        <UploadDropzone onUpload={upload} />
      </div>
      <DocumentPreviewModal document={selectedDoc} onClose={() => setSelectedDoc(null)} />
    </div>
  );
}
