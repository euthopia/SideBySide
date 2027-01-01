import { lazy, Suspense, useEffect } from "react";
import { Route, Switch, useLocation } from "wouter";
import { EnvironmentBadge } from "./EnvironmentBadge.tsx";
import { ErrorBoundary } from "./ErrorBoundary.tsx";
import { OfflineNotice } from "./OfflineNotice.tsx";

const HomeScreen = lazy(() => import("../features/home/HomeScreen.tsx"));
const InviteScreen = lazy(() => import("../features/invite/InviteScreen.tsx"));
const JoinScreen = lazy(() => import("../features/join/JoinScreen.tsx"));
const CodeScreen = lazy(() => import("../features/join/CodeScreen.tsx"));
const PrivacyScreen = lazy(() => import("../features/privacy/PrivacyScreen.tsx"));
const ReportScreen = lazy(() => import("../features/report/ReportScreen.tsx"));
const BoothRoute = lazy(() => import("./BoothRoute.tsx"));
const SoloBooth = lazy(() => import("../features/solo/index.ts"));
const NotFoundScreen = lazy(() => import("./NotFoundScreen.tsx"));

export function App() {
  useTopOfPageOnNavigation();
  return (
    <ErrorBoundary>
      <OfflineNotice />
      <Suspense>
        <Switch>
          <Route path="/" component={HomeScreen} />
          <Route path="/invite" component={InviteScreen} />
          <Route path="/join/:inviteKey">
            {({ inviteKey }) => <JoinScreen key={inviteKey} inviteKey={inviteKey} />}
          </Route>
          <Route path="/code" component={CodeScreen} />
          <Route path="/booth" component={BoothRoute} />
          <Route path="/solo" component={SoloBooth} />
          <Route path="/privacy" component={PrivacyScreen} />
          <Route path="/report" component={ReportScreen} />
          <Route component={NotFoundScreen} />
        </Switch>
      </Suspense>
      <EnvironmentBadge />
    </ErrorBoundary>
  );
}

function useTopOfPageOnNavigation() {
  const [path] = useLocation();
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs because the path changed.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [path]);
}
