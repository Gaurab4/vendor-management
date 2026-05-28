import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { fetchFlags } from "../api/client";

export default function FlagsPage() {
  const [flags, setFlags] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFlags().then((data) => {
      setFlags(data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-agave-navy">Compliance flags</h2>
        <p className="text-sm text-slate-500">Expired docs, low confidence, and missing fields</p>
      </div>

      <div className="card divide-y divide-slate-100">
        {loading &&
          [1, 2, 3].map((i) => (
            <div key={i} className="p-4">
              <div className="skeleton h-16 w-full" />
            </div>
          ))}
        {!loading &&
          flags.map((f) => (
            <div key={f.id} className="flex gap-4 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100">
                <AlertTriangle className="h-5 w-5 text-agave-orange" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-agave-navy">{f.type.replace(/_/g, " ")}</p>
                  <p className="text-xs text-slate-400">{new Date(f.createdAt).toLocaleString()}</p>
                </div>
                <p className="mt-1 text-sm text-slate-600">{f.message}</p>
                <p className="mt-2 text-xs font-medium text-slate-500">
                  {f.vendor} · {f.documentType}
                </p>
              </div>
            </div>
          ))}
        {!loading && !flags.length && (
          <p className="p-8 text-center text-sm text-slate-500">No active flags. You&apos;re all caught up.</p>
        )}
      </div>
    </div>
  );
}
