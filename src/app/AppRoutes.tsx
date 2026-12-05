import { Link, Navigate, Route, Routes } from "react-router";
import { SiteLayout } from "./SiteLayout";
import { HomePage } from "../pages/HomePage";
import { EventsPage } from "../pages/EventsPage";
import { EventDetailsPage } from "../pages/EventDetailsPage";

function RoutePage({ title }: { title: string }) {
  return (
    <section className="route-page">
      <h1>{title}</h1>
      <Link to="/">Back to home</Link>
    </section>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="events">
          <Route index element={<EventsPage />} />
          <Route path=":id" element={<EventDetailsPage />} />
        </Route>
        <Route path="login" element={<Navigate to="/?auth=login" replace />} />
        <Route
          path="register"
          element={<Navigate to="/?auth=register" replace />}
        />
        <Route path="*" element={<RoutePage title="Page not found" />} />
      </Route>
    </Routes>
  );
}
