import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import DashboardPage from "./pages/DashboardPage";
import DocumentsPage from "./pages/DocumentsPage";
import VendorsPage from "./pages/VendorsPage";
import FlagsPage from "./pages/FlagsPage";

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/documents" element={<DocumentsPage />} />
        <Route path="/vendors" element={<VendorsPage />} />
        <Route path="/flags" element={<FlagsPage />} />
      </Routes>
    </Layout>
  );
}
