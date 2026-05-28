import { useRef, useState } from "react";
import { Upload } from "lucide-react";

export default function UploadDropzone({ onUpload }) {
  const [dragging, setDragging] = useState(false);
  const [vendorName, setVendorName] = useState("");
  const inputRef = useRef(null);

  const handleFiles = (files) => {
    const first = files?.[0];
    if (!first) return;
    onUpload(first, vendorName);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`card flex flex-col p-5 transition ${
        dragging ? "border-agave-green ring-2 ring-agave-green/30" : ""
      }`}
    >
      <div className="mb-3 flex items-center gap-2">
        <Upload className="h-5 w-5 text-agave-navy" />
        <h3 className="font-semibold text-agave-navy">Upload document</h3>
      </div>
      <p className="mb-4 text-sm text-slate-500">Drag and drop PDF, JPG, or PNG for AI extraction.</p>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept=".pdf,.png,.jpg,.jpeg"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <input
        value={vendorName}
        onChange={(e) => setVendorName(e.target.value)}
        placeholder="Vendor name (optional)"
        className="mb-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-agave-navy focus:outline-none focus:ring-1 focus:ring-agave-navy"
      />
      <button type="button" className="btn-outline w-full" onClick={() => inputRef.current?.click()}>
        Choose file
      </button>
    </div>
  );
}
