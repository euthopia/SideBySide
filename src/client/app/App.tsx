import { lazy, Suspense, useEffect } from "react";
import { Route, Router, Switch, useLocation } from "wouter";
import HomeScreen from "../features/home/HomeScreen.tsx";
import { LoadingScreen } from "../ui/index.ts";
import { EnvironmentBadge } from "./EnvironmentBadge.tsx";
import { ErrorBoundary } from "./ErrorBoundary.tsx";
import { OfflineNotice } from "./OfflineNotice.tsx";
import { smoothNavigation } from "./smooth-navigation.ts";

const loadInvite = () => import("../features/invite/InviteScreen.tsx");
const loadBooth = () => import("./BoothRoute.tsx");
const loadSoloBooth = () => import("../features/solo/index.ts");

const InviteScreen = lazy(loadInvite);
const JoinScreen = lazy(() => import("../features/join/JoinScreen.tsx"));
const CodeScreen = lazy(() => import("../features/join/CodeScreen.tsx"));
const PrivacyScreen = lazy(() => import("../features/privacy/PrivacyScreen.tsx"));
const ReportScreen = lazy(() => import("../features/report/ReportScreen.tsx"));
const ContinueScreen = lazy(() => import("../features/continue/ContinueScreen.tsx"));
const BoothRoute = lazy(loadBooth);
const SoloBooth = lazy(loadSoloBooth);
const StartHeartScreen = lazy(() => import("../features/heart/StartHeartScreen.tsx"));
const HeartScreen = lazy(() => import("../features/heart/HeartScreen.tsx"));
const DaysScreen = lazy(() => import("../features/days/DaysScreen.tsx"));
const DuoScreen = lazy(() => import("../features/days/DuoScreen.tsx"));
const PartiesScreen = lazy(() => import("../features/party/PartiesScreen.tsx"));
const PartyScreen = lazy(() => import("../features/party/PartyScreen.tsx"));
const TripScreen = lazy(() => import("../features/trip/TripScreen.tsx"));
const SampleBooth = lazy(() => import("../features/sample/SampleBooth.tsx"));
const StudioScreen = lazy(() => import("../features/studio/StudioScreen.tsx"));
const StyleScreen = lazy(() => import("../features/studio/StyleScreen.tsx"));
const WardrobeScreen = lazy(() => import("../features/wardrobe/WardrobeScreen.tsx"));
const DeskScreen = lazy(() => import("../features/desk/DeskScreen.tsx"));
const NotFoundScreen = lazy(() => import("./NotFoundScreen.tsx"));

export function App() {
  useTopOfPageOnNavigation();
  useBoothReadyInAdvance();
  return (
    <ErrorBoundary>
      <OfflineNotice />
      <Router aroundNav={smoothNavigation}>
        <Suspense fallback={<LoadingScreen />}>
          <Switch>
            <Route path="/" component={HomeScreen} />
            <Route path="/invite" component={InviteScreen} />
            <Route path="/join/:inviteKey">
              {({ inviteKey }) => <JoinScreen key={inviteKey} inviteKey={inviteKey} />}
            </Route>
            <Route path="/code" component={CodeScreen} />
            <Route path="/booth" component={BoothRoute} />
            <Route path="/continue" component={ContinueScreen} />
            <Route path="/solo" component={SoloBooth} />
            <Route path="/solo/four-sides" component={SoloBooth} />
            <Route path="/heart" component={StartHeartScreen} />
            <Route path="/heart/:heartId">
              {({ heartId }) => <HeartScreen key={heartId} heartId={heartId} />}
            </Route>
            <Route path="/days" component={DaysScreen} />
            <Route path="/days/:duoId">
              {({ duoId }) => <DuoScreen key={duoId} duoId={duoId} />}
            </Route>
            <Route path="/party" component={PartiesScreen} />
            <Route path="/party/:partyId">
              {({ partyId }) => <PartyScreen key={partyId} partyId={partyId} />}
            </Route>
            <Route path="/trip" component={TripScreen} />
            <Route path="/sample" component={SampleBooth} />
            <Route path="/studio" component={StudioScreen} />
            <Route path="/style/:film/:frame">
              {({ film, frame }) => <StyleScreen film={film} frame={frame} />}
            </Route>
            <Route path="/wardrobe" component={WardrobeScreen} />
            <Route path="/privacy" component={PrivacyScreen} />
            <Route path="/report" component={ReportScreen} />
            <Route path="/desk" component={DeskScreen} />
            <Route component={NotFoundScreen} />
          </Switch>
        </Suspense>
      </Router>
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

/** Fetches what the first screen leads to once that has loaded, the likeliest first. */
function useBoothReadyInAdvance() {
  useEffect(() => {
    const connection: { saveData?: boolean } | undefined = Reflect.get(navigator, "connection");
    if (connection?.saveData) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // A failure here costs nothing: opening a page asks again and reports any problem.
    const fetchAhead = () =>
      void loadInvite()
        .catch(() => undefined)
        .then(() => {
          timer = setTimeout(() => void Promise.allSettled([loadBooth(), loadSoloBooth()]), 1_500);
        });
    if (document.readyState === "complete") fetchAhead();
    else window.addEventListener("load", fetchAhead, { once: true });
    return () => {
      window.removeEventListener("load", fetchAhead);
      clearTimeout(timer);
    };
  }, []);
}
