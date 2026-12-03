import { Link, Navigate, Route, Routes } from "react-router-dom";

import { Layout } from "./components/Layout";
import { AnalyticsTab } from "./pages/AnalyticsTab";
import { AnomaliesTab } from "./pages/AnomaliesTab";
import { AssistantTab } from "./pages/AssistantTab";
import { CleanTab } from "./pages/CleanTab";
import { DatasetLayout } from "./pages/DatasetLayout";
import { DatasetsPage } from "./pages/DatasetsPage";
import { OverviewPage } from "./pages/OverviewPage";
import { PreviewTab } from "./pages/PreviewTab";
import { ReportTab } from "./pages/ReportTab";

function NotFound() {
  return (
    <div className="py-20 text-center">
      <p className="text-sm font-semibold text-brand">404</p>
      <h1 className="mt-2 text-2xl font-semibold">Page not found</h1>
      <Link to="/" className="btn mt-6">
        Back to overview
      </Link>
    </div>
  );
}

export function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/datasets" element={<DatasetsPage />} />
        <Route path="/datasets/:id" element={<DatasetLayout />}>
          <Route index element={<Navigate to="preview" replace />} />
          <Route path="preview" element={<PreviewTab />} />
          <Route path="analytics" element={<AnalyticsTab />} />
          <Route path="clean" element={<CleanTab />} />
          <Route path="anomalies" element={<AnomaliesTab />} />
          <Route path="assistant" element={<AssistantTab />} />
          <Route path="report" element={<ReportTab />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}
