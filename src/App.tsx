import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "@/components/layout/MainLayout";
import Dashboard from "@/pages/Dashboard";
import BatchList from "@/pages/BatchList";
import BatchCreate from "@/pages/BatchCreate";
import BatchDetail from "@/pages/BatchDetail";
import RecallSearch from "@/pages/RecallSearch";
import RecallList from "@/pages/RecallList";
import RecallDetail from "@/pages/RecallDetail";
import ScheduleCalendar from "@/pages/ScheduleCalendar";
import AppointmentList from "@/pages/AppointmentList";
import AppointmentCreate from "@/pages/AppointmentCreate";
import OccupancyOverview from "@/pages/OccupancyOverview";
import OccupancyHistory from "@/pages/OccupancyHistory";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Dashboard />} />

          <Route path="/batches">
            <Route index element={<BatchList />} />
            <Route path="new" element={<BatchCreate />} />
            <Route path=":id" element={<BatchDetail />} />
          </Route>

          <Route path="/recalls">
            <Route index element={<Navigate to="/recalls/search" replace />} />
            <Route path="search" element={<RecallSearch />} />
            <Route path="list" element={<RecallList />} />
            <Route path=":id" element={<RecallDetail />} />
          </Route>

          <Route path="/schedule">
            <Route index element={<ScheduleCalendar />} />
            <Route path="appointments">
              <Route index element={<AppointmentList />} />
              <Route path="new" element={<AppointmentCreate />} />
            </Route>
          </Route>

          <Route path="/occupancy">
            <Route index element={<OccupancyOverview />} />
            <Route path="history" element={<OccupancyHistory />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Router>
  );
}
