import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8000",
});

export const fetchMetrics = async () => (await api.get("/api/dashboard/metrics")).data;
export const fetchDocuments = async (params = {}) => (await api.get("/api/documents", { params })).data;
export const fetchVendors = async () => (await api.get("/api/vendors")).data;
export const fetchVendorDetail = async (id) => (await api.get(`/api/vendors/${id}`)).data;
export const fetchFlags = async () => (await api.get("/api/flags")).data;
export const syncGmail = async () => (await api.post("/api/sync/gmail")).data;
export const getGmailOAuthUrl = async () => (await api.get("/api/auth/gmail/url")).data;

export const uploadDocument = async (file, vendorName) => {
  const body = new FormData();
  body.append("file", file);
  body.append("vendor_name", vendorName || "Unknown Vendor");
  return (await api.post("/api/documents/upload", body)).data;
};

export default api;
