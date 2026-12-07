import { AllEventsLink } from "../features/events/components/AllEventsLink";
import { Navigate, Route, Routes } from "react-router";
import { AuthenticatedContext } from "../features/auth/AuthSessionContext";
import { SiteLayout } from "./SiteLayout";
import { HomePage } from "../pages/HomePage";
import { EventsPage } from "../pages/EventsPage";
import { EventDetailsPage } from "../pages/EventDetailsPage";

import { AddEventPage } from "../pages/AddEventPage";
import { MyTicketsPage } from "../pages/MyTicketsPage";

function RoutePage({ title }: { title: string }) {
  return (
    <section className="route-page">
      <h1>{title}</h1>
      <div className="catalog-subpage-nav">
        <AllEventsLink />
      </div>
    </section>
  );
}

export function AppRoutes({
  isAuthenticated = false,
}: {
  isAuthenticated?: boolean;
}) {
  return (
    <AuthenticatedContext value={isAuthenticated}>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          <Route path="events">
            <Route index element={<EventsPage />} />
            <Route path="new" element={<AddEventPage />} />
            <Route path="expired" element={<EventsPage expiredOnly />} />
            <Route path=":id" element={<EventDetailsPage />} />
          </Route>
          <Route path="my-tickets" element={<MyTicketsPage />} />
          <Route
            path="profile"
            element={<Navigate to="/events?auth=login" replace />}
          />
          <Route
            path="settings"
            element={<Navigate to="/events/expired" replace />}
          />
          <Route
            path="login"
            element={<Navigate to="/?auth=login" replace />}
          />
          <Route
            path="register"
            element={<Navigate to="/?auth=register" replace />}
          />
          <Route path="*" element={<RoutePage title="Page not found" />} />
        </Route>
      </Routes>
    </AuthenticatedContext>
  );
}
