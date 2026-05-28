const COMPLIANCE_CHECKS = [
  { key: "lien", label: "Lien Waiver", matchers: ["lien waiver", "lien"] },
  { key: "coi", label: "Certificate of Insurance", matchers: ["certificate of insurance", "coi", "insurance"] },
  { key: "w9", label: "W-9", matchers: ["w9", "w-9"] },
];

function matchesType(docType, matchers) {
  const t = (docType || "").toLowerCase();
  return matchers.some((m) => t.includes(m));
}

export function buildComplianceItems(documents = []) {
  const now = new Date();
  const soon = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  return COMPLIANCE_CHECKS.map(({ key, label, matchers }) => {
    const doc = documents.find((d) => matchesType(d.type, matchers));

    if (!doc) {
      return { key, label, status: "action", subtitle: "Action Required", highlight: true };
    }

    const exp = doc.expirationDate ? new Date(doc.expirationDate) : null;
    const openFlags = (doc.flags || []).filter((f) => !f.resolved);

    if (openFlags.length || (exp && exp < now)) {
      return { key, label, status: "action", subtitle: "Action Required", highlight: true };
    }

    if (exp && exp <= soon) {
      return { key, label, status: "warn", subtitle: "Expiring Soon", highlight: false };
    }

    return { key, label, status: "compliant", subtitle: "Compliant", highlight: false };
  });
}
