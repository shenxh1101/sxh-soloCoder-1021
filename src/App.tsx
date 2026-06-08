import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useEffect } from "react";
import Layout from "@/components/layout/Layout";
import Dashboard from "@/pages/Dashboard";
import EmissionEntry from "@/pages/EmissionEntry";
import Projects from "@/pages/Projects";
import Reports from "@/pages/Reports";
import { useEnergyStore } from "@/store/useEnergyStore";
import { useProjectStore } from "@/store/useProjectStore";
import { useReportStore } from "@/store/useReportStore";

export default function App() {
  const initEnergyData = useEnergyStore((state) => state.initData);
  const initProjectData = useProjectStore((state) => state.initData);
  const initReportData = useReportStore((state) => state.initData);

  useEffect(() => {
    initEnergyData();
    initProjectData();
    initReportData();
  }, [initEnergyData, initProjectData, initReportData]);

  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/emission" element={<EmissionEntry />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
}
