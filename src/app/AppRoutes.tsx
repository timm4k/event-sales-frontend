import { FinishSignupPage } from "../pages/FinishSignupPage";
import { finishSignupPath } from "../features/auth/authApi";
import { ConfirmEmailPage } from "../pages/ConfirmEmailPage";
import { useAuthSession } from "../features/auth/useAuthSession";
import { AllEventsLink } from "../features/events/components/AllEventsLink";
import { Navigate, Route, Routes } from "react-router";
import { AuthSessionContext } from "../features/auth/AuthSessionContext";
import { SiteLayout } from "./SiteLayout";
import { HomePage } from "../pages/HomePage";
import { EventsPage } from "../pages/EventsPage";
import { EventDetailsPage } from "../pages/EventDetailsPage";

import { AddEventPage, EditEventPage } from "../pages/AddEventPage";
import { MyTicketsPage } from "../pages/MyTicketsPage";
import { MyEventsPage } from "../pages/MyEventsPage";
import { ProfilePage } from "../pages/ProfilePage";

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

export function AppRoutes() {
  const session = useAuthSession();
  return (
    <AuthSessionContext value={session}>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          <Route path={finishSignupPath} element={<FinishSignupPage />} />
          <Route path="confirm-email" element={<ConfirmEmailPage />} />
          <Route path="events">
            <Route index element={<EventsPage />} />
            <Route path="new" element={<AddEventPage />} />
            <Route path="my" element={<MyEventsPage />} />
            <Route path="expired" element={<EventsPage expiredOnly />} />
            <Route path=":id/edit" element={<EditEventPage />} />
            <Route path=":id" element={<EventDetailsPage />} />
          </Route>
          <Route path="my-tickets" element={<MyTicketsPage />} />
          <Route path="profile" element={<ProfilePage />} />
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
    </AuthSessionContext>
  );
}
