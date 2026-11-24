import type { CampaignType } from '@abtest/shared';
import { lazy, Suspense, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import {
  ApiError,
  getExperiment,
  me,
  takeSsoResult,
  TOTP_REQUIRED,
  type ExperimentRecord,
  type Me,
} from './api';
import { currentRoute, expParam, go, type Route } from './nav';
import { Login } from './pages/Login';
import { AppShell } from './shell';
import { Button, LoadingBlock, Spinner } from './ui';

/**
 * Cada tela vira um arquivo carregado na primeira vez que abre (o app era um arquivo só de 777 KB).
 */
function page<M, P>(load: () => Promise<M>, pick: (m: M) => ComponentType<P>) {
  return lazy(() => load().then((m) => ({ default: pick(m) })));
}
const EditorView = page(
  () => import('./EditorView'),
  (m) => m.EditorView,
);
const ActivityPage = page(
  () => import('./pages/Activity'),
  (m) => m.ActivityPage,
);
const ApprovalsPage = page(
  () => import('./pages/Approvals'),
  (m) => m.ApprovalsPage,
);
const AudiencesPage = page(
  () => import('./pages/Audiences'),
  (m) => m.AudiencesPage,
);
const MentionsPage = page(
  () => import('./pages/Comments'),
  (m) => m.MentionsPage,
);
const CohortsPage = page(
  () => import('./pages/Cohorts'),
  (m) => m.CohortsPage,
);
const DashboardPage = page(
  () => import('./pages/Dashboard'),
  (m) => m.DashboardPage,
);
const EventsPage = page(
  () => import('./pages/Events'),
  (m) => m.EventsPage,
);
const ExperimentList = page(
  () => import('./pages/Experiments'),
  (m) => m.ExperimentList,
);
const FlagsPage = page(
  () => import('./pages/Flags'),
  (m) => m.FlagsPage,
);
const FormsPage = page(
  () => import('./pages/Forms'),
  (m) => m.FormsPage,
);
const FunnelsPage = page(
  () => import('./pages/Funnels'),
  (m) => m.FunnelsPage,
);
const JourneysPage = page(
  () => import('./pages/Journeys'),
  (m) => m.JourneysPage,
);
const HeatmapsPage = page(
  () => import('./pages/Heatmaps'),
  (m) => m.HeatmapsPage,
);
const HeatmapViewer = page(
  () => import('./pages/Heatmaps'),
  (m) => m.HeatmapViewer,
);
const InstallPage = page(
  () => import('./pages/Install'),
  (m) => m.InstallPage,
);
const AcceptInvite = page(
  () => import('./pages/Invite'),
  (m) => m.AcceptInvite,
);
const IntegrationsPage = page(
  () => import('./pages/Integrations'),
  (m) => m.IntegrationsPage,
);
const OptimizePage = page(
  () => import('./pages/Optimize'),
  (m) => m.OptimizePage,
);
const PopupsPage = page(
  () => import('./pages/Popups'),
  (m) => m.PopupsPage,
);
const PredictivePage = page(
  () => import('./pages/Predictive'),
  (m) => m.PredictivePage,
);
const PrivacyPage = page(
  () => import('./pages/Privacy'),
  (m) => m.PrivacyPage,
);
const ProfilePage = page(
  () => import('./pages/Profiles'),
  (m) => m.ProfilePage,
);
const ProfilesPage = page(
  () => import('./pages/Profiles'),
  (m) => m.ProfilesPage,
);
const SurveyReportPage = page(
  () => import('./pages/Surveys'),
  (m) => m.SurveyReportPage,
);
const SurveysPage = page(
  () => import('./pages/Surveys'),
  (m) => m.SurveysPage,
);
const RecordingPlayer = page(
  () => import('./pages/Recordings'),
  (m) => m.RecordingPlayer,
);
const RecordingsPage = page(
  () => import('./pages/Recordings'),
  (m) => m.RecordingsPage,
);
const RecosPage = page(
  () => import('./pages/Recos'),
  (m) => m.RecosPage,
);
const SecurityPage = page(
  () => import('./pages/Security'),
  (m) => m.SecurityPage,
);
const TotpGate = page(
  () => import('./pages/Security'),
  (m) => m.TotpGate,
);
const SegmentsPage = page(
  () => import('./pages/Segments'),
  (m) => m.SegmentsPage,
);
const SitesPage = page(
  () => import('./pages/Sites'),
  (m) => m.SitesPage,
);
const GroupsPage = page(
  () => import('./pages/Groups'),
  (m) => m.GroupsPage,
);
const ReportPage = page(
  () => import('./pages/Report'),
  (m) => m.ReportPage,
);
const ServerExperimentPage = page(
  () => import('./pages/ServerExperiment'),
  (m) => m.ServerExperimentPage,
);
const TeamPage = page(
  () => import('./pages/Team'),
  (m) => m.TeamPage,
);
const TrustPage = page(
  () => import('./pages/Trust'),
  (m) => m.TrustPage,
);

/** Telas dentro da moldura (menu lateral). Chave = `?view=`. */
const PAGES: Record<string, (user: Me, route: Route) => ReactNode> = {
  tests: (user, r) => (
    <ExperimentList
      key={r.params.get('type')}
      user={user}
      type={(r.params.get('type') as CampaignType) || undefined}
    />
  ),
  home: () => <DashboardPage />,
  mentions: () => <MentionsPage />,
  install: (user) => <InstallPage user={user} />,
  integrations: (user) => <IntegrationsPage user={user} />,
  privacy: (user) => <PrivacyPage user={user} />,
  team: (user) => <TeamPage user={user} />,
  security: (user) => <SecurityPage user={user} />,
  activity: (_, r) => <ActivityPage params={r.params} />,
  approvals: (user) => <ApprovalsPage user={user} />,
  events: () => <EventsPage />,
  flags: (user) => <FlagsPage user={user} />,
  groups: (user) => <GroupsPage user={user} />,
  sites: (user) => <SitesPage user={user} />,
  optimize: (user) => <OptimizePage user={user} />,
  popups: (user) => <PopupsPage user={user} />,
  profiles: () => <ProfilesPage />,
  segments: (user) => <SegmentsPage user={user} />,
  profile: (_, r) => <ProfilePage key={r.params.get('id')} id={r.params.get('id') ?? ''} />,
  recos: (user) => <RecosPage user={user} />,
  surveys: (user) => <SurveysPage user={user} />,
  survey: (user, r) => (
    <SurveyReportPage key={r.params.get('id')} id={r.params.get('id') ?? ''} user={user} />
  ),
  audiences: (user) => <AudiencesPage user={user} />,
  server: (user, r) => (
    <ServerExperimentPage key={r.params.get('id')} id={r.params.get('id') ?? ''} accountId={user.accountId} />
  ),
  heatmaps: () => <HeatmapsPage />,
  forms: () => <FormsPage />,
  funnels: (user) => <FunnelsPage user={user} />,
  journeys: () => <JourneysPage />,
  cohorts: () => <CohortsPage />,
  predictive: (user) => <PredictivePage user={user} />,
  recordings: (_, r) => <RecordingsPage params={r.params} />,
  report: (user, r) => (
    <ReportPage key={r.params.get('id')} id={r.params.get('id') ?? ''} params={r.params} user={user} />
  ),
};

function FullPageSpinner({ label }: { label: string }) {
  return (
    <div className="grid min-h-full place-items-center text-gray-500">
      <span className="flex items-center gap-2 text-sm">
        <Spinner /> {label}
      </span>
    </div>
  );
}

/** Volta do SSO: lida uma vez, antes do primeiro render (o token vira cookie httpOnly). */
const ssoError = takeSsoResult();

export function App() {
  return (
    <Suspense fallback={<FullPageSpinner label="Carregando…" />}>
      <Screens />
    </Suspense>
  );
}

function Screens() {
  const [user, setUser] = useState<Me | null | undefined>(undefined); // sessão no cookie: o /me diz se há
  const [exp, setExp] = useState(expParam);
  const [route, setRoute] = useState(currentRoute);
  const [record, setRecord] = useState<ExperimentRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user === undefined) me().then(setUser, () => setUser(null));
  }, [user]);
  useEffect(() => {
    // A conta passou a exigir duas etapas no meio do uso: recarrega o /me (mostra a configuração).
    const onRequired = () => setUser(undefined);
    addEventListener(TOTP_REQUIRED, onRequired);
    return () => removeEventListener(TOTP_REQUIRED, onRequired);
  }, []);
  useEffect(() => {
    const onPop = () => {
      setExp(expParam());
      setRoute(currentRoute());
    };
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, []);
  useEffect(() => {
    setRecord(null);
    setError(null);
    if (!user || !exp) return;
    getExperiment(exp).then(setRecord, (e: Error) =>
      setError(e instanceof ApiError && e.status === 404 ? 'Experimento não encontrado.' : e.message),
    );
  }, [user, exp]);

  // Página pública (20.6): sem login.
  if (location.pathname.replace(/\/+$/, '') === '/seguranca') return <TrustPage />;
  const invite = route.params.get('invite');
  if (invite) return <AcceptInvite token={invite} />;
  if (user === undefined) return <FullPageSpinner label="Carregando…" />;
  // Depois do login, busca o /me (traz as contas da pessoa para o menu).
  if (!user) return <Login onLogin={() => setUser(undefined)} initialError={ssoError} />;
  if (user.totpRequired) return <TotpGate user={user} onDone={() => setUser(undefined)} />;
  if (!exp && route.view === 'heatmap' && route.params.get('url'))
    return (
      <HeatmapViewer
        key={route.params.get('url')}
        url={route.params.get('url')!}
        days={route.params.get('days')}
      />
    );
  if (!exp && route.view === 'recording' && route.params.get('id'))
    return <RecordingPlayer key={route.params.get('id')} id={route.params.get('id')!} />;
  if (!exp) {
    const view = PAGES[route.view] ? route.view : 'tests';
    return (
      <AppShell
        user={user}
        view={
          view === 'report' || view === 'server'
            ? 'tests'
            : view === 'survey'
              ? 'surveys'
              : view === 'profile'
                ? 'profiles'
                : view === 'tests' && route.params.get('type')
                  ? `tests:${route.params.get('type')}`
                  : view
        }
      >
        <Suspense fallback={<LoadingBlock rows={6} />}>{PAGES[view]!(user, route)}</Suspense>
      </AppShell>
    );
  }
  if (error)
    return (
      <div className="grid min-h-full place-items-center">
        <div className="text-center">
          <p role="alert" className="text-red-600">
            {error}
          </p>
          <Button className="mt-4" onClick={() => go(null)}>
            Voltar aos experimentos
          </Button>
        </div>
      </div>
    );
  return record ? (
    <EditorView key={record.experiment.id} record={record} user={user} />
  ) : (
    <FullPageSpinner label="Abrindo experimento…" />
  );
}
