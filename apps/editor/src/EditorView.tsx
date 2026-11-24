import { ChevronRight, GripVertical, MousePointer2, MousePointerClick, TriangleAlert, X } from 'lucide-react';
import { selectorFragility } from '@abtest/selector';
import { matchUrl } from '@abtest/snippet/segment';
import { stripPii, type ApplyResult, type ElementInfo, type HeatmapMode } from '@abtest/shared';
import {
  Fragment,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import {
  API_URL,
  createEditSession,
  duplicateExperiment,
  frameUrl,
  getConflicts,
  getHeatmap,
  PENDING_TEXT,
  publish,
  saveExperiment,
  type Conflict,
  type ExperimentRecord,
  type HeatmapFilters,
  type Me,
} from './api';
import { go, navigate } from './nav';
import { Button, Dialog, Modal, Spinner, useToast } from './ui';
import { endExtensionSession, extCall, startExtensionSession } from './extension';
import { AiPanel, takeIdeaSeed, type AiPreview, type IdeaSeed } from './components/AiPanel';
import { ChangesPanel } from './components/ChangesPanel';
import { HealthPanel } from './components/HealthPanel';
import { HeatmapPanel, type HeatmapResult } from './components/HeatmapPanel';
import { PromptDialog, type PromptRequest } from './components/PromptDialog';
import { PropertiesPanel } from './components/PropertiesPanel';
import {
  EMPTY_GOAL,
  SETTINGS_STEPS,
  SettingsPanel,
  STATUS_LABEL,
  StatusSelect,
  configWarnings,
  stepMissing,
  type GoalDraft,
  type SettingsStep,
} from './components/SettingsPanel';
import { VersionsPanel } from './components/VersionsPanel';
import { DEVICE_WIDTH, TopBar, type Device, type Mode } from './components/TopBar';
import { PreviewLinks } from './components/PreviewLinks';
import { ScheduleButton } from './components/Schedules';
import { connectAgent, type AgentPeer } from './connection';
import { activeVariation, currentPage, initialState, onPage, reducer } from './store';

// Monaco é pesado: só carrega quando a aba de código é aberta.
const CodePanel = lazy(() => import('./components/CodePanel'));
type Tab = 'element' | 'changes' | 'ai' | 'code' | 'health' | 'versions';

interface Props {
  record: ExperimentRecord;
  user: Me;
}

/** Sem `hello` do snippet nesse tempo, o site provavelmente bloqueia iframe ou não tem o snippet. */
const CONNECT_TIMEOUT_MS = 5000;
/** Script da conta fica 5 min no cache do navegador (CDN_CACHE na API) e a revalidação vale na visita seguinte. */
const SNIPPET_CACHE_MIN = 6;

export function EditorView({ record, user }: Props) {
  const accountId = user.accountId;
  const toast = useToast();
  const [state, dispatch] = useReducer(reducer, record, (r) => initialState(r.experiment, r.editorUrl));
  /** Página aberta no iframe, sem parâmetros com dado pessoal (não vão para o teste salvo, D-099). */
  const setPageUrl = (url: string) => {
    const r = stripPii(url);
    if (r.removed.length)
      toast('info', `Tiramos da URL do teste parâmetros com dados pessoais: ${r.removed.join(', ')}.`);
    dispatch({ type: 'setUrl', url: r.url });
  };
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [readyCount, setReadyCount] = useState(0);
  const [mode, setMode] = useState<Mode>('edit');
  const [device, setDevice] = useState<Device>('desktop');
  const [selected, setSelected] = useState<ElementInfo | null>(null);
  const [applyResult, setApplyResult] = useState<ApplyResult | null>(null);
  /** Teste recém-criado de uma ideia (18.2): abre na aba IA com a mudança sugerida. */
  const [ideaSeed, setIdeaSeed] = useState<IdeaSeed | null>(() => takeIdeaSeed(record.experiment.id));
  const [tab, setTab] = useState<Tab>(ideaSeed ? 'ai' : 'element');
  const [runJS, setRunJS] = useState(false);
  const [prompt, setPrompt] = useState<PromptRequest | null>(null);
  /** Configurações (status, tráfego, páginas, metas) ficam numa janela própria, fora da edição. */
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [step, setStep] = useState<SettingsStep>('hypothesis');
  /** Campo inválido no passo aberto (ex.: tráfego 150%): segura Próximo e Concluir. */
  const [fieldError, setFieldError] = useState('');
  /** Pendências mostradas ao clicar em Concluir (null = ainda não conferiu). */
  const [review, setReview] = useState<string[] | null>(null);
  useEffect(() => {
    setFieldError('');
    setReview(null);
  }, [step, settingsOpen]);
  /** Status que vale no site (o da última publicação); o seletor só muda o rascunho até publicar. */
  const [liveStatus, setLiveStatus] = useState(record.experiment.status);
  const [goal, setGoal] = useState<GoalDraft>(EMPTY_GOAL);
  /** "Escolher no site": o próximo elemento selecionado vira o seletor da meta. */
  const picking = useRef(false);
  const [pickingGoal, setPickingGoal] = useState(false);
  const iframe = useRef<HTMLIFrameElement>(null);
  const peer = useRef<AgentPeer | null>(null);
  const variation = activeVariation(state);
  /** Teste multipágina: páginas do funil e a aberta no iframe (sem página = fora do funil, só navegar). */
  const funnel = state.experiment.pages?.length ? state.experiment.pages : undefined;
  const page = currentPage(state);
  const offFunnel = !!funnel && !page;
  const ops = useMemo(
    () => variation.operations.filter(onPage({ pages: funnel }, page?.id)),
    [variation, funnel, page?.id],
  );
  const siteOrigin = new URL(state.url).origin;
  /**
   * URL carregada no iframe (só muda quando o usuário digita outra). `state.url` acompanha a página ATUAL
   * (navegação dentro do iframe chega pelo `ready`/`navigated`) sem recarregar o iframe.
   */
  const [frameSrcUrl, setFrameSrcUrl] = useState(state.url);

  useEffect(() => {
    createEditSession().then(setToken, (e: Error) => setError(e.message));
  }, []);

  // Conexão com o agent (refeita quando muda o origin do site).
  useEffect(() => {
    if (!token) return;
    const c = connectAgent({
      frame: () => iframe.current?.contentWindow,
      siteOrigin,
      token,
      onPrompt: (kind, title, initial) =>
        new Promise((resolve) => setPrompt({ kind, title, initial, resolve })),
    });
    peer.current = c.peer;
    const offs = [
      c.peer.on('ready', ({ url }) => {
        const clean = new URL(url);
        clean.searchParams.delete('abt_edit');
        setPageUrl(clean.href);
        setConnected(true);
        setReadyCount((n) => n + 1); // cada navegação do iframe gera novo ready → reenviar estado
      }),
      c.peer.on('selected', (info) => {
        if (picking.current && info) {
          picking.current = false;
          setPickingGoal(false);
          setGoal((g) => ({ ...g, value: info.target.selector }));
          setStep('goals');
          setSettingsOpen(true);
          return;
        }
        setSelected(info);
        if (info) setTab('element');
      }),
      c.peer.on('operation', ({ draft, original }) => {
        // Texto editado de volta para o do site: desfaz a alteração em vez de gravar uma que não muda nada.
        if (draft.type === 'setText' && draft.value.trim() === original?.trim())
          return dispatch({ type: 'revertText', target: draft.target });
        dispatch({ type: 'addOperation', draft });
        if (selectorFragility(draft.target.selector) === 'high') setFragileWarning(draft.target.selector);
      }),
      c.peer.on('navigated', ({ url }) => setPageUrl(url)),
      c.peer.on('heatmapStatus', ({ missing }) => setHeatMissing(missing)),
    ];
    return () => {
      offs.forEach((f) => f());
      c.dispose();
      peer.current = null;
      setConnected(false);
    };
  }, [token, siteOrigin]);

  // Modo e variação: reenviados a cada mudança e a cada (re)conexão.
  useEffect(() => {
    if (!connected) return;
    // Fora das páginas do funil não há onde gravar alterações: só navegar.
    peer.current
      ?.call('setMode', { mode: mode === 'edit' && !offFunnel ? 'edit' : 'browse' })
      .catch(() => {});
  }, [connected, readyCount, mode, offFunnel]);

  /** Variação por texto (IA): propostas aplicadas no iframe por cima da variação até aplicar ou descartar. */
  const [aiPreview, setAiPreview] = useState<AiPreview | null>(null);
  // Outra página, variação ou modo: as propostas valiam para o DOM de antes.
  useEffect(() => setAiPreview(null), [readyCount, state.activeVariationId, page?.id, mode]);

  useEffect(() => {
    if (!connected) return;
    peer.current
      ?.call('applyVariation', {
        operations: aiPreview ? [...ops, ...aiPreview.ops] : ops,
        customCSS: variation.customCSS,
        customJS: variation.customJS,
        runJS,
      })
      .then(setApplyResult, () => {});
  }, [connected, readyCount, variation, ops, runJS, aiPreview]);

  // Mapa de calor: filtros, dados da API e quantos seletores não existem na página atual.
  const [heatFilters, setHeatFilters] = useState<HeatmapFilters>({});
  const [heat, setHeat] = useState<HeatmapResult | null>(null);
  const [heatMode, setHeatMode] = useState<HeatmapMode>('heat');
  const [heatMissing, setHeatMissing] = useState(0);
  useEffect(() => {
    if (!connected) return;
    if (mode !== 'heatmap') {
      peer.current?.call('hideHeatmap', {}).catch(() => {});
      return;
    }
    let live = true;
    setHeat(null);
    const filters = heatFilters.variationId
      ? { ...heatFilters, experimentId: state.experiment.id }
      : heatFilters;
    getHeatmap(state.url, filters)
      .then((data) => live && setHeat(data))
      .catch((e: Error) => toast('error', `Mapa de calor: ${e.message}`));
    return () => {
      live = false;
    };
  }, [mode, connected, readyCount, heatFilters, state.url, state.experiment.id]);
  // Desenha (ou redesenha ao trocar o tipo de mapa, sem buscar de novo).
  useEffect(() => {
    if (!connected || mode !== 'heatmap' || !heat) return;
    const { page: _page, ...data } = heat;
    peer.current?.call('showHeatmap', { ...data, mode: heatMode }).then(
      (r) => setHeatMissing(r.missing),
      () => {},
    );
  }, [connected, mode, heat, heatMode]);
  /** Seletor frágil da última alteração criada (aviso até o usuário fechar). */
  const [fragileWarning, setFragileWarning] = useState<string | null>(null);
  // Teste no ar aberto no editor: avisa uma vez (fechável) que editar mistura os dados.
  const [liveWarning, setLiveWarning] = useState(true);
  /** Fallback da extensão: 'idle' → 'missing' (não instalada) | 'active' (sessão aberta; iframe recarregado). */
  const [ext, setExt] = useState<'idle' | 'missing' | 'active'>('idle');
  const [frameKey, setFrameKey] = useState(0);

  const tryExtension = useCallback(async () => {
    if (!token) return;
    if (!(await extCall('ping'))) return setExt('missing');
    const r = await startExtensionSession({ siteOrigin, token, accountId, apiUrl: API_URL });
    if (!r?.ok) return toast('error', `Extensão recusou a sessão: ${r?.error ?? 'sem resposta'}`);
    setExt('active');
    setFrameKey((k) => k + 1); // recarrega o iframe já com os headers liberados
  }, [token, siteOrigin, accountId, toast]);

  // Extensão instalada → abre a sessão ANTES de carregar o iframe: headers de bloqueio removidos e cookies do
  // site com SameSite=None (usuário continua logado no site dentro do editor). Sem extensão: segue direto.
  const [extChecked, setExtChecked] = useState(false);
  useEffect(() => {
    if (!token) return;
    let live = true;
    // Domínio novo: segura o iframe até a sessão da extensão valer para ele (cookies/headers liberados antes).
    setExtChecked(false);
    (async () => {
      if (await extCall('ping')) {
        const r = await startExtensionSession({ siteOrigin, token, accountId, apiUrl: API_URL });
        if (live && r?.ok) setExt('active');
      }
      if (live) setExtChecked(true);
    })();
    return () => {
      live = false;
    };
  }, [token, siteOrigin, accountId]);

  // Não conectou a tempo → tenta a extensão automaticamente (uma vez).
  useEffect(() => {
    if (!token || connected || ext !== 'idle') return;
    const t = setTimeout(tryExtension, CONNECT_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [token, connected, ext, tryExtension, frameKey]);

  useEffect(() => () => void endExtensionSession(), []);
  // Conflitos são calculados pela API sobre a versão SALVA (recarregados ao abrir e a cada salvamento).
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const loadConflicts = useCallback(
    () => getConflicts(record.experiment.id).then(setConflicts, () => {}),
    [record.experiment.id],
  );
  useEffect(() => void loadConflicts(), [loadConflicts]);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [previewLinks, setPreviewLinks] = useState(false);

  /** Versão do registro aberta aqui: a API recusa salvar por cima de quem salvou depois (outra sessão). */
  const baseUpdatedAt = useRef(record.updatedAt);
  /** Grava na API só se houver mudança. Conflitos são recarregados em segundo plano (não seguram o botão). */
  const persist = useCallback(async () => {
    if (!state.dirty) return null;
    const r = await saveExperiment({
      experiment: state.experiment,
      projectId: record.projectId,
      editorUrl: state.url,
      updatedAt: baseUpdatedAt.current,
    });
    baseUpdatedAt.current = r.updatedAt ?? baseUpdatedAt.current;
    dispatch({ type: 'saved' });
    setSavedAt(new Date().toISOString());
    void loadConflicts();
    return r.version;
  }, [state.dirty, state.experiment, state.url, record.projectId, loadConflicts]);

  const save = useCallback(async () => {
    if (saving || !state.dirty) return;
    setSaving(true);
    try {
      const v = await persist();
      toast('success', v ? `Salvo (versão ${v}).` : 'Nada para salvar.');
    } catch (e) {
      const stale = (e as { status?: number }).status === 409 && /outra sessão/.test((e as Error).message);
      toast(
        'error',
        `Não foi possível salvar: ${(e as Error).message}`,
        stale ? { label: 'Recarregar', onClick: () => location.reload() } : undefined,
      );
    } finally {
      setSaving(false);
    }
  }, [saving, state.dirty, persist, toast]);

  const doPublish = async () => {
    if (publishing) return;
    setPublishing(true);
    try {
      await persist();
      const r = await publish();
      if ('pending' in r) return toast('info', PENDING_TEXT);
      const { version } = r;
      const status = state.experiment.status;
      const running = status === 'running';
      setLiveStatus(status);
      toast(
        running ? 'success' : 'info',
        running
          ? `Publicado (publicação ${version}). Visitantes novos recebem na hora; quem já abriu o site, em até ${SNIPPET_CACHE_MIN} min (cache do script).`
          : status === 'paused'
            ? `Publicado (publicação ${version}). Teste pausado: saiu do site e os visitantes veem a página original.`
            : `Publicado (publicação ${version}). Este teste está como "${STATUS_LABEL[status]}" e não vai ao site; para colocá-lo no ar, escolha "Em execução" em Configurações.`,
        running
          ? { label: 'Ver no site', href: state.url }
          : status === 'paused'
            ? undefined
            : { label: 'Abrir configurações', onClick: () => setSettingsOpen(true) },
      );
      // Aviso de conflito depois, sem atrasar a confirmação da publicação.
      getConflicts(record.experiment.id).then(
        (list) => {
          const live = list.filter((c) => c.status === 'running');
          if (running && live.length)
            toast(
              'error',
              `Conflito: ${live.map((c) => `"${c.name}"`).join(', ')} também altera(m) os mesmos elementos e está(ão) em execução.`,
            );
        },
        () => {},
      );
    } catch (e) {
      toast('error', `Não foi possível publicar: ${(e as Error).message}`);
    } finally {
      setPublishing(false);
    }
  };

  // Fechar/recarregar a aba com alterações não salvas: o navegador pergunta.
  useEffect(() => {
    if (!state.dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', onUnload);
    return () => removeEventListener('beforeunload', onUnload);
  }, [state.dirty]);

  /** Carrega outra página no iframe (barra de endereço ou página do funil). */
  const openUrl = (url: string) => {
    setConnected(false);
    setFrameSrcUrl(url);
    // Mesma src (o usuário navegou dentro do iframe e volta à página inicial): recria o iframe.
    if (url === frameSrcUrl) setFrameKey((k) => k + 1);
    dispatch({ type: 'setUrl', url });
  };

  /** A página aberta casa com as regras de URL do experimento? (mesma lógica do snippet) */
  const pageInSegmentation = (() => {
    const urls = state.experiment.segmentation.urls;
    if (urls.some((r) => r.exclude && matchUrl(r, state.url))) return false;
    const inc = urls.filter((r) => !r.exclude);
    return !inc.length || inc.some((r) => matchUrl(r, state.url));
  })();

  useEffect(() => {
    document.title = `${state.dirty ? '● ' : ''}${state.experiment.name} · Experimenta`;
  }, [state.dirty, state.experiment.name]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || (e.target as HTMLElement).closest('input,textarea,.monaco-editor'))
        return;
      if (e.key.toLowerCase() === 'z') {
        e.preventDefault();
        dispatch({ type: e.shiftKey ? 'redo' : 'undo' });
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        void save();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save]);

  return (
    <div className="flex h-screen flex-col bg-paper text-gray-900">
      <TopBar
        name={state.experiment.name}
        status={liveStatus}
        type={state.experiment.type}
        sections={state.experiment.type === 'mvt' ? state.experiment.sections : undefined}
        onMvt={dispatch}
        saving={saving}
        publishing={publishing}
        savedAt={savedAt}
        onBack={() => (state.dirty ? setLeaving(true) : go(null))}
        onRename={(name) => dispatch({ type: 'patchExperiment', patch: { name } })}
        variations={state.experiment.variations}
        activeId={state.activeVariationId}
        mode={mode}
        device={device}
        canUndo={state.past.length > 0}
        canRedo={state.future.length > 0}
        dirty={state.dirty}
        connected={connected}
        url={state.url}
        onSelectVariation={(id) => dispatch({ type: 'selectVariation', id })}
        onAddVariation={() => dispatch({ type: 'addVariation' })}
        onMode={setMode}
        onDevice={setDevice}
        onUndo={() => dispatch({ type: 'undo' })}
        onRedo={() => dispatch({ type: 'redo' })}
        onSave={() => void save()}
        onPublish={doPublish}
        onSettings={() => {
          setStep('hypothesis');
          setSettingsOpen(true);
        }}
        onPreviewLink={() => setPreviewLinks(true)}
        schedule={
          <ScheduleButton
            experimentId={state.experiment.id}
            name={state.experiment.name}
            canEdit={user.role !== 'viewer'}
            variant="inverseOutline"
          />
        }
        onReport={() => (state.dirty ? setLeaving(true) : navigate('report', { id: state.experiment.id }))}
        onUrl={(url) => {
          openUrl(url);
          // Segmentação ainda é a padrão (só a página inicial)? Acompanha a nova página.
          const urls = state.experiment.segmentation.urls;
          const only = urls.length === 1 ? urls[0] : undefined;
          if (
            only &&
            only.match === 'exact' &&
            !only.exclude &&
            only.value === state.url &&
            url !== state.url
          ) {
            dispatch({
              type: 'patchExperiment',
              patch: { segmentation: { ...state.experiment.segmentation, urls: [{ ...only, value: url }] } },
            });
            toast(
              'info',
              `O experimento agora roda em ${url.replace(/^https?:[/][/]/, '')} (ajuste em Configurações).`,
            );
          }
        }}
      />
      {!connected && ext === 'missing' && (
        <div
          role="alert"
          className="bg-yellow-50 px-4 py-2 text-sm text-yellow-900"
          data-testid="ext-missing"
        >
          O site não respondeu ao editor: ele bloqueia iframes ou ainda não tem o snippet instalado.{' '}
          <a className="underline" href="/abtest-extension.zip" download>
            Baixe a extensão
          </a>{' '}
          (descompacte → chrome://extensions → modo desenvolvedor → “Carregar sem compactação”) e{' '}
          <button className="underline" onClick={tryExtension}>
            tente de novo
          </button>
          .
        </div>
      )}
      {ext === 'active' && (
        <div className="bg-blue-50 px-4 py-1 text-xs text-blue-800" data-testid="ext-active">
          Editando via extensão (headers de bloqueio de iframe removidos só nesta aba).
        </div>
      )}
      {liveWarning && liveStatus === 'running' && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 bg-amber-50 px-4 py-2 text-sm text-amber-900"
          data-testid="live-warning"
        >
          <span>
            <TriangleAlert size={15} className="mr-1 inline align-[-2px]" aria-hidden="true" />
            Este teste está no ar. Publicar mudanças aqui altera o que quem já está no teste vê e mistura no
            relatório os dados de antes e depois. Prefira criar uma nova versão (cópia em rascunho, com
            contagem do zero).
          </span>
          <span className="flex shrink-0 items-center gap-2">
            {user.role !== 'viewer' && (
              <Button
                size="sm"
                data-testid="live-duplicate"
                onClick={async () => {
                  try {
                    const { id } = await duplicateExperiment(state.experiment.id);
                    toast('success', 'Nova versão criada como rascunho.');
                    go(id);
                  } catch (e) {
                    toast('error', (e as Error).message);
                  }
                }}
              >
                Criar nova versão
              </Button>
            )}
            <button onClick={() => setLiveWarning(false)} aria-label="Fechar">
              <X size={16} />
            </button>
          </span>
        </div>
      )}
      {error && (
        <div role="alert" className="bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
      {fragileWarning && (
        <div
          role="alert"
          className="flex justify-between gap-2 bg-yellow-50 px-4 py-2 text-sm text-yellow-900"
          data-testid="fragile-warning"
        >
          <span>
            <TriangleAlert size={15} className="mr-1 inline align-[-2px]" aria-hidden="true" />
            Alteração com seletor frágil (<code>{fragileWarning}</code>): depende da posição ou de classes
            geradas e pode quebrar quando o site mudar. Peça ao time do site um <code>id</code> ou{' '}
            <code>data-testid</code> estável nesse elemento. A impressão digital tenta curar, mas não é
            garantida.
          </span>
          <button onClick={() => setFragileWarning(null)} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>
      )}
      {funnel && (
        <nav
          aria-label="Páginas do funil"
          data-testid="funnel-bar"
          className={`flex flex-wrap items-center gap-1 border-b px-4 py-1.5 text-sm ${offFunnel ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-gray-900/10 bg-white'}`}
        >
          <span className="mr-1 text-xs text-gray-500">Funil:</span>
          {funnel.map((p, i) => {
            const n = variation.operations.filter(onPage(state.experiment, p.id)).length;
            return (
              <Fragment key={p.id}>
                {i > 0 && <ChevronRight size={14} className="text-gray-500" aria-hidden="true" />}
                <button
                  data-testid="funnel-page"
                  aria-current={page?.id === p.id ? 'page' : undefined}
                  title={p.url}
                  onClick={() => page?.id !== p.id && openUrl(p.url)}
                  className={`rounded px-2 py-0.5 ${page?.id === p.id ? 'bg-ink text-white' : 'hover:bg-gray-900/5'}`}
                >
                  {i + 1}. {p.name}
                  <span className="ml-1 text-xs opacity-70">({n})</span>
                </button>
              </Fragment>
            );
          })}
          {offFunnel && (
            <>
              <span className="ml-3 flex-1">
                <TriangleAlert size={15} className="mr-1 inline align-[-2px]" aria-hidden="true" />
                Esta página não faz parte do funil: só dá para navegar.
              </span>
              <Button
                size="sm"
                onClick={() => dispatch({ type: 'addPage', url: state.url })}
                data-testid="funnel-add"
              >
                Adicionar esta página ao funil
              </Button>
            </>
          )}
        </nav>
      )}
      {!pageInSegmentation && !funnel && (
        <div
          className="flex items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900"
          data-testid="segment-warning"
        >
          <span>
            <TriangleAlert size={15} className="mr-1 inline align-[-2px]" aria-hidden="true" />
            Esta página não está na segmentação do experimento: visitantes aqui <b>não</b> verão as
            alterações.
          </span>
          <Button
            size="sm"
            onClick={() =>
              dispatch({
                type: 'patchExperiment',
                patch: {
                  segmentation: {
                    ...state.experiment.segmentation,
                    urls: [
                      ...state.experiment.segmentation.urls,
                      { match: 'exact', value: state.url, exclude: false },
                    ],
                  },
                },
              })
            }
          >
            Incluir esta página
          </Button>
        </div>
      )}
      {pickingGoal && (
        <div
          className="flex items-center justify-between gap-3 bg-brand-50 px-4 py-2 text-sm text-brand-900"
          data-testid="goal-picking"
        >
          <span>
            <MousePointerClick size={15} className="mr-1 inline align-[-2px]" aria-hidden="true" />
            Clique no elemento da meta no site.
          </span>
          <Button
            size="sm"
            onClick={() => {
              picking.current = false;
              setPickingGoal(false);
              setStep('goals');
              setSettingsOpen(true);
            }}
          >
            Cancelar
          </Button>
        </div>
      )}
      {variation.redirect && (
        <div className="bg-brand-50 px-4 py-1.5 text-sm text-brand-900" data-testid="redirect-banner">
          <b>{variation.name}</b> redireciona os visitantes para{' '}
          <code className="font-mono text-xs">{variation.redirect.url}</code>. Alterações visuais aqui não
          valem para ela. Mude o destino em Configurações.
        </div>
      )}
      {mode === 'preview' && (
        <div
          className="bg-orange-50 px-4 py-1 text-center text-sm text-orange-800"
          data-testid="preview-banner"
        >
          Preview de <b>{variation.name}</b>: o site funciona normalmente. Volte para “Editar” para alterar.
        </div>
      )}
      <div className="flex min-h-0 flex-1">
        <main className="grid-paper relative flex min-w-0 flex-1 justify-center overflow-auto bg-gray-100 p-3">
          {!connected && ext !== 'missing' && !error && (
            <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-gray-100/70 backdrop-blur-[1px]">
              <div className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 text-sm text-gray-600 shadow-lg">
                <Spinner className="h-5 w-5 text-brand-500" />
                <span>
                  Conectando ao site…
                  <span className="block text-xs text-gray-500">
                    {state.url.replace(/^https?:[/][/]/, '')}
                  </span>
                </span>
              </div>
            </div>
          )}
          {token && extChecked && (
            <iframe
              ref={iframe}
              key={frameKey}
              title="Site em edição"
              data-testid="site-frame"
              src={frameUrl(frameSrcUrl, token)}
              style={{ width: DEVICE_WIDTH[device] }}
              className="h-full max-w-full rounded-md border-0 bg-white shadow-[0_10px_30px_-12px_rgb(22_24_29/0.35)] ring-1 ring-gray-900/10 transition-[width]"
            />
          )}
        </main>
        {mode === 'heatmap' && (
          <aside className="w-80 shrink-0 overflow-y-auto border-l border-gray-200 bg-white">
            <HeatmapPanel
              mode={heatMode}
              onMode={setHeatMode}
              variations={state.experiment.variations}
              filters={heatFilters}
              onFilters={setHeatFilters}
              data={heat}
              missing={heatMissing}
              onHighlight={(selector) => peer.current?.call('highlight', { selector }).catch(() => {})}
            />
          </aside>
        )}
        {mode !== 'preview' && mode !== 'heatmap' && (
          <aside
            className="w-80 shrink-0 overflow-y-auto border-l border-gray-200 bg-white xl:w-96"
            data-testid="sidebar"
          >
            <nav
              className="flex flex-wrap border-b border-gray-900/10 bg-white px-2 text-[12.5px]"
              role="tablist"
            >
              {(
                [
                  ['element', 'Elemento'],
                  ['changes', `Alterações (${ops.length})`],
                  ['ai', 'IA'],
                  ['code', 'CSS/JS'],
                  ['health', 'Saúde'],
                  ['versions', 'Versões'],
                ] as [Tab, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={tab === id}
                  data-testid={`side-${id}`}
                  onClick={() => setTab(id)}
                  className={`-mb-px border-b-2 px-2 py-2.5 whitespace-nowrap ${tab === id ? 'border-ink font-medium text-ink' : 'border-transparent text-gray-500 hover:text-gray-800'}`}
                >
                  {label}
                  {id === 'changes' && applyResult && applyResult.failed.length > 0 && (
                    <span className="ml-1 text-red-600" title="Alterações que não encontraram o elemento">
                      <TriangleAlert size={12} className="inline align-[-1px]" aria-hidden="true" />
                      {applyResult.failed.length}
                    </span>
                  )}
                </button>
              ))}
            </nav>
            {tab === 'element' &&
              (selected ? (
                <PropertiesPanel
                  info={selected}
                  operations={ops}
                  onUpsert={(draft, coalesceKey) => dispatch({ type: 'upsertOperation', draft, coalesceKey })}
                  onRevertText={(target, coalesceKey) =>
                    dispatch({ type: 'revertText', target, coalesceKey })
                  }
                  onSelectSelector={(selector) =>
                    peer.current?.call('select', { selector }).then(setSelected, () => {})
                  }
                />
              ) : (
                <div className="p-6 text-center text-sm text-gray-500">
                  <div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-md bg-ink text-lime">
                    <MousePointer2 size={18} aria-hidden="true" />
                  </div>
                  <p className="font-medium text-gray-700">Selecione um elemento</p>
                  <p className="mt-1">
                    Clique para selecionar, duplo clique para editar o texto, botão direito para mais opções e
                    a alça <GripVertical size={13} className="inline align-[-2px]" aria-label="alça" /> para
                    arrastar.
                  </p>
                </div>
              ))}
            {tab === 'changes' && (
              <ChangesPanel
                operations={ops}
                conflicts={conflicts}
                result={applyResult}
                onHighlight={(selector) => peer.current?.call('highlight', { selector }).catch(() => {})}
                onSelect={(selector) =>
                  peer.current?.call('select', { selector }).then(setSelected, () => {})
                }
                onRemove={(id) => dispatch({ type: 'removeOperation', id })}
                // `to` é a posição na lista desta página; a ordem guardada é a da variação inteira.
                onMove={(id, to) =>
                  ops[to] &&
                  dispatch({ type: 'moveOperation', id, to: variation.operations.indexOf(ops[to]) })
                }
              />
            )}
            {tab === 'ai' && (
              <AiPanel
                blocked={
                  user.role === 'viewer'
                    ? 'Seu papel é só leitura: não cria alterações.'
                    : !connected
                      ? 'Esperando o site conectar.'
                      : offFunnel
                        ? 'Esta página não faz parte do funil.'
                        : variation.redirect
                          ? 'Esta variação redireciona: alterações visuais não valem para ela.'
                          : undefined
                }
                preview={aiPreview}
                base={ops.length}
                snapshot={() =>
                  peer.current
                    ? peer.current.call('pageSummary', {})
                    : Promise.reject(new Error('Site desconectado.'))
                }
                onPreview={setAiPreview}
                onApply={() => {
                  if (!aiPreview) return;
                  dispatch({
                    type: 'addOperations',
                    drafts: aiPreview.ops.map(({ id: _id, order: _order, ...d }) => d),
                  });
                  toast(
                    'success',
                    `${aiPreview.ops.length} alteraç${aiPreview.ops.length === 1 ? 'ão adicionada' : 'ões adicionadas'} à variação (Ctrl+Z desfaz).`,
                  );
                  setAiPreview(null);
                  setTab('changes');
                }}
                onHighlight={(selector) => peer.current?.call('highlight', { selector }).catch(() => {})}
                seed={ideaSeed}
                onSeedUsed={() => setIdeaSeed((s) => s && { ...s, used: true })}
              />
            )}
            {tab === 'versions' && (
              <VersionsPanel
                experimentId={state.experiment.id}
                dirty={state.dirty}
                onRestored={() => location.reload()}
              />
            )}
            {tab === 'health' && (
              <HealthPanel
                experimentId={state.experiment.id}
                variation={variation}
                onHighlight={(selector) => peer.current?.call('highlight', { selector }).catch(() => {})}
                onAdopt={(op, selector) =>
                  dispatch({
                    type: 'updateOperation',
                    id: op.id,
                    draft: {
                      ...op,
                      target: {
                        ...op.target,
                        selector,
                        alternates: [
                          op.target.selector,
                          ...op.target.alternates.filter((a) => a !== selector),
                        ],
                      },
                    },
                  })
                }
              />
            )}
            {tab === 'code' && (
              <Suspense fallback={<p className="p-3 text-sm text-gray-500">Carregando editor…</p>}>
                <CodePanel
                  key={variation.id}
                  css={variation.customCSS}
                  js={variation.customJS}
                  runJS={runJS}
                  onCSS={(value) => dispatch({ type: 'setCustom', field: 'customCSS', value })}
                  onJS={(value) => dispatch({ type: 'setCustom', field: 'customJS', value })}
                  onRunJS={setRunJS}
                />
              </Suspense>
            )}
          </aside>
        )}
      </div>
      <PromptDialog req={prompt} onClose={() => setPrompt(null)} />
      {previewLinks && (
        <PreviewLinks
          onClose={() => setPreviewLinks(false)}
          experimentId={state.experiment.id}
          variations={state.experiment.variations}
          activeId={state.activeVariationId}
          dirty={state.dirty}
          onSave={persist}
        />
      )}
      {settingsOpen && (
        <Dialog
          label="Configurações do experimento"
          testId="settings-modal"
          className="w-[min(56rem,calc(100vw-2rem))]"
          onClose={() => setSettingsOpen(false)}
        >
          <div className="flex max-h-[90vh] flex-col">
            <header className="border-b border-gray-100 px-5 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg">Configurações do experimento</h2>
                  <p className="text-xs text-gray-500">
                    Passo a passo: hipótese, variação, objetivos e conferência. Salve para gravar.
                  </p>
                </div>
                <button
                  onClick={() => setSettingsOpen(false)}
                  className="text-gray-500 hover:text-gray-600"
                  aria-label="Fechar"
                  data-testid="settings-close"
                >
                  <X size={16} />
                </button>
              </div>
              <ol className="mt-3 flex flex-wrap gap-1.5" aria-label="Passos">
                {SETTINGS_STEPS.map(([id, label], i) => {
                  const done = !stepMissing(state.experiment, id);
                  return (
                    <li key={id}>
                      <button
                        onClick={() => setStep(id)}
                        aria-current={step === id ? 'step' : undefined}
                        className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${step === id ? 'border-ink bg-ink text-white' : 'border-gray-900/10 text-gray-600 hover:bg-gray-50'}`}
                        data-testid={`settings-step-${id}`}
                      >
                        <span
                          className={`grid h-4 w-4 place-items-center rounded-full font-mono text-[11px] ${done && id !== 'qa' ? 'bg-lime text-ink' : step === id ? 'bg-white/20' : 'bg-gray-100'}`}
                        >
                          {done && id !== 'qa' ? '✓' : i + 1}
                        </span>
                        {label}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </header>
            <div className="overflow-y-auto px-5 py-4">
              <SettingsPanel
                experiment={state.experiment}
                step={step}
                url={state.url}
                dispatch={dispatch}
                goal={goal}
                onGoal={setGoal}
                onFieldError={setFieldError}
                onPick={() => {
                  picking.current = true;
                  setPickingGoal(true);
                  setSettingsOpen(false);
                  setMode('edit');
                }}
                qa={
                  <div className="flex flex-col gap-3 md:col-span-2" data-testid="qa-step">
                    {configWarnings(state.experiment).length > 0 && (
                      <div
                        role="status"
                        className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"
                        data-testid="qa-warnings"
                      >
                        <p className="font-medium">Precisa de atenção</p>
                        <ul className="mt-1 list-disc pl-4">
                          {configWarnings(state.experiment).map((w) => (
                            <li key={w}>{w}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <p className="text-gray-600">
                      Confira antes de publicar. No site abre um painel de QA com o log de cada página: se a
                      regra de URL bateu, qual variação foi aplicada, alteração que não achou o elemento e as
                      metas que dispararam (eventos de QA não entram nos relatórios).
                    </p>
                    <div className="rounded-md border border-gray-900/10 p-3">
                      <p className="font-medium text-ink">Rascunho (antes de publicar)</p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        Link de pré-visualização: mostra a variação salva e o painel de QA, sem publicar.
                      </p>
                      <Button
                        size="sm"
                        className="mt-2"
                        onClick={() => {
                          setSettingsOpen(false);
                          setPreviewLinks(true);
                        }}
                      >
                        Criar link de pré-visualização
                      </Button>
                    </div>
                    <div className="rounded-md border border-gray-900/10 p-3">
                      <p className="font-medium text-ink">Publicado e em execução</p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        Modo QA: força a variação (ignora audiência e tráfego) e mostra o mesmo painel.
                        Precisa estar publicado com status "Em execução".
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {state.experiment.variations.map((v) => {
                          const u = new URL(state.url);
                          u.searchParams.set('ab_force', `${state.experiment.key}:${v.key}`);
                          return (
                            <a
                              key={v.id}
                              href={u.href}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-md border border-gray-900/15 px-2.5 py-1 text-xs hover:bg-gray-50"
                              data-testid={`qa-link-${v.key}`}
                            >
                              {v.name} ↗
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                }
              />
            </div>
            <footer className="flex flex-wrap items-center gap-2 border-t border-gray-100 bg-gray-50 px-5 py-3">
              <StatusSelect
                experiment={state.experiment}
                pending={state.experiment.status !== liveStatus}
                onChange={(patch) => dispatch({ type: 'patchExperiment', patch })}
              />
              <span
                className="flex-1 text-right text-xs text-signal"
                role="status"
                data-testid="step-missing"
              >
                {review ? (
                  <span data-testid="settings-review">Antes de concluir: {review.join(' ')}</span>
                ) : (
                  fieldError || stepMissing(state.experiment, step)
                )}
              </span>
              {step !== 'hypothesis' && (
                <Button
                  variant="ghost"
                  onClick={() =>
                    setStep(SETTINGS_STEPS[SETTINGS_STEPS.findIndex(([id]) => id === step) - 1]![0])
                  }
                >
                  Voltar
                </Button>
              )}
              {step !== 'qa' && (
                <Button
                  disabled={!!fieldError || !!stepMissing(state.experiment, step)}
                  onClick={() =>
                    setStep(SETTINGS_STEPS[SETTINGS_STEPS.findIndex(([id]) => id === step) + 1]![0])
                  }
                  data-testid="settings-next"
                >
                  Próximo
                </Button>
              )}
              <Button
                variant="primary"
                disabled={!!fieldError}
                onClick={() => {
                  // Concluir confere todos os passos: o primeiro incompleto abre; só avisos pedem 2º clique.
                  const missing = SETTINGS_STEPS.filter(([id]) => stepMissing(state.experiment, id));
                  if (missing.length) {
                    const list = missing.map(
                      ([id, label]) => `${label}: ${stepMissing(state.experiment, id)}`,
                    );
                    setStep(missing[0]![0]);
                    return setTimeout(() => setReview(list));
                  }
                  const warnings = configWarnings(state.experiment);
                  if (warnings.length && !review) return setReview(warnings);
                  setSettingsOpen(false);
                }}
                data-testid="settings-done"
              >
                {review && !SETTINGS_STEPS.some(([id]) => stepMissing(state.experiment, id))
                  ? 'Concluir mesmo assim'
                  : 'Concluir'}
              </Button>
            </footer>
          </div>
        </Dialog>
      )}
      <Modal
        open={leaving}
        onClose={() => setLeaving(false)}
        title="Sair sem salvar?"
        testId="leave-modal"
        footer={
          <>
            <Button variant="ghost" onClick={() => setLeaving(false)}>
              Continuar editando
            </Button>
            <Button variant="danger" onClick={() => go(null)} data-testid="leave-discard">
              Descartar
            </Button>
            <Button
              variant="primary"
              loading={saving}
              onClick={async () => {
                setSaving(true);
                try {
                  await persist();
                  go(null);
                } catch (e) {
                  toast('error', `Não foi possível salvar: ${(e as Error).message}`);
                  setSaving(false);
                }
              }}
            >
              Salvar e sair
            </Button>
          </>
        }
      >
        <p className="text-sm text-gray-600">Há alterações que ainda não foram salvas neste experimento.</p>
      </Modal>
    </div>
  );
}
