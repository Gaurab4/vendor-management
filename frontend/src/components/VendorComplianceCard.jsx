import { AlertCircle, CheckCircle2 } from "lucide-react";
import ComplianceProgressRing from "./ComplianceProgressRing";

function StatusIcon({ status }) {
  if (status === "compliant") {
    return (
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-agave-green/20">
        <CheckCircle2 className="h-5 w-5 text-agave-green" strokeWidth={2.5} />
      </span>
    );
  }
  if (status === "warn") {
    return (
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-agave-orange/20">
        <AlertCircle className="h-5 w-5 text-agave-orange" strokeWidth={2.5} />
      </span>
    );
  }
  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-agave-orange/20">
      <AlertCircle className="h-5 w-5 text-agave-orange" strokeWidth={2.5} />
    </span>
  );
}

export default function VendorComplianceCard({ vendorName, items, showProgress = true }) {
  const completed = items.filter((i) => i.status === "compliant").length;
  const total = items.length || 3;

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0 flex-1">
        <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">{vendorName}</p>
        <div className="space-y-2.5">
          {items.map((item) => (
            <div
              key={item.key}
              className={`flex items-center gap-3 rounded-xl px-4 py-3.5 transition ${
                item.highlight ? "bg-white text-agave-navy shadow-md" : "bg-white/5 text-white"
              }`}
            >
              <StatusIcon status={item.status} />
              <div className="min-w-0 flex-1">
                <p className={`text-base font-semibold ${item.highlight ? "text-agave-navy" : "text-white"}`}>
                  {item.label}
                </p>
                <p className={`text-sm ${item.highlight ? "text-slate-500" : "text-slate-400"}`}>{item.subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      {showProgress && <ComplianceProgressRing completed={completed} total={total} />}
    </div>
  );
}
