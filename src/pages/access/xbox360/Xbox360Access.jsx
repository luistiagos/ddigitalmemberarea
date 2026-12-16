import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Download,
  ExternalLink,
  FolderArchive,
  Gamepad2,
  Laptop,
  PlayCircle,
  Smartphone,
  Tv,
  Zap,
} from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/hooks/useAuth';
import { clearAuth, buildLoginRedirect } from '@/utils/auth';
import { logApiError } from '@/utils/logError';
import { getUserEntitledSystems } from '@/services/accessService';
import {
  AccessStatusState,
  GuideWarningModal,
  PcDeliveryPanel,
  SupportStrip,
} from '../components/DeliveryBlocks';
import { persistGuideVisited, readGuideVisited } from '../utils/deliveryAccess';
import {
  XBOX360_DEVICES,
  XBOX360_PC_VIDEOS,
  XBOX360_URLS,
  classifyXbox360Access,
  getEntitledXbox360Catalogs,
  isMobileUserAgent,
} from './xbox360Config';

const PAGE_PUBLIC_URL = 'https://digitalmemberarea.digitalstoregames.com/access/xbox360';
const GUIDE_VISITED_STORAGE_KEY = 'xbox360GuideVisited';

function DeviceIcon({ deviceId, className = 'h-7 w-7' }) {
  if (deviceId === 'pc') return <Laptop className={className} />;
  if (deviceId === 'xbox360') return <Gamepad2 className={className} />;
  return <Tv className={className} />;
}

/* ── Entrega 1: PC ou Notebook (Windows) ── */
function PcDeliveryStep({ userEmail, isMobile }) {
  return (
    <PcDeliveryPanel
      userEmail={userEmail}
      isMobile={isMobile}
      installerUrl={XBOX360_URLS.pcInstaller}
      pagePublicUrl={PAGE_PUBLIC_URL}
      whatsappSupport={XBOX360_URLS.whatsappSupport}
      videos={XBOX360_PC_VIDEOS}
    />
  );
}

/* ── Entrega 2: Console Xbox 360 ──
 * - Botao principal unico leva ao guia interativo (que ja pergunta PC vs Celular, RGH vs Travado e entrega os arquivos certos).
 * - Abaixo, secao "Ja conheco" com os arquivos prontos de PC e Celular + acesso aos jogos.
 * - Se o usuario NUNCA acessou o guia e clicar em qualquer item pronto de "Ja conheco",
 *   exibe aviso recomendando ver o guia primeiro e pergunta se quer mesmo continuar/baixar sem ter visto.
 * - Para quem ja acessou o guia, o download/acesso acontece direto sem aviso.
 */
function Xbox360DeliveryStep({ catalogs, hasVisitedGuide, onMarkGuideVisited }) {
  const [showAlreadyKnow, setShowAlreadyKnow] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  const handleOpenGuide = () => {
    onMarkGuideVisited();
  };

  const handleReadyItemClick = (event, item) => {
    if (hasVisitedGuide) {
      return;
    }
    event.preventDefault();
    setPendingAction(item);
  };

  return (
    <section
      data-testid="panel-xbox360"
      aria-label="Colocar jogos no Console Xbox 360"
      className="space-y-5 animate-fade-in"
    >
      <div className="rounded-3xl border border-emerald-400/40 bg-gradient-to-b from-[#13291e] via-[#172133] to-[#131c2e] p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
        <div className="text-center space-y-2.5">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
            <Gamepad2 className="h-7 w-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Colocar os Jogos no Xbox 360
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto leading-relaxed">
            Nosso{' '}
            <strong>Guia Passo a Passo</strong> já identifica o seu console e mostra o caminho
            certinho para você — seja pelo <strong>computador</strong> ou pelo{' '}
            <strong>celular Android</strong> — já com todos os downloads na hora certa.
          </p>
        </div>

        {/* Botao principal unico para o Guia */}
        <a
          href={XBOX360_URLS.xbox360Guide}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="cta-xbox360-guide"
          onClick={handleOpenGuide}
          className="flex flex-col items-center justify-center w-full rounded-2xl bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:from-[#15803d] hover:to-[#16a34a] active:scale-[0.99] text-white py-4 px-6 shadow-[0_8px_28px_rgba(34,197,94,0.35)] transition-all no-underline text-center"
        >
          <span className="inline-flex items-center gap-2.5 font-extrabold text-base sm:text-lg">
            <PlayCircle className="h-5 w-5 shrink-0" />
            <span>ACESSAR GUIA PASSO A PASSO</span>
            <ExternalLink className="h-4 w-4 opacity-80 shrink-0" />
          </span>
          <span className="text-xs font-medium text-emerald-50/90 mt-0.5">
            Comece aqui · Mostra todo o fluxo em vídeo (PC ou Celular)
          </span>
        </a>

        {/* Secao "Ja conheco" recolhida por padrao */}
        <div className="pt-3 border-t border-white/10 space-y-3">
          <button
            type="button"
            data-testid="toggle-xbox360-already-know"
            onClick={() => setShowAlreadyKnow((prev) => !prev)}
            aria-expanded={showAlreadyKnow}
            className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-slate-950/45 hover:bg-slate-900/70 px-4 py-3.5 text-left transition-colors cursor-pointer"
          >
            <div>
              <span className="block text-sm font-bold text-white">Já conheço</span>
              <span className="block text-xs text-slate-400">
                Arquivos prontos (PC e Celular) e acesso aos jogos
              </span>
            </div>
            {showAlreadyKnow ? (
              <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
            )}
          </button>

          {showAlreadyKnow && (
            <div
              data-testid="xbox360-already-know-content"
              className="rounded-2xl border border-slate-700/80 bg-slate-950/60 p-4 sm:p-5 space-y-4 animate-fade-in"
            >
              {/* Fluxo PC */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                  <Laptop className="h-3.5 w-3.5" />
                  <span>Fluxo para PC (Windows)</span>
                </p>
                <a
                  href={XBOX360_URLS.xbox360Companion}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="ready-xbox360-companion"
                  onClick={(e) =>
                    handleReadyItemClick(e, {
                      type: 'download',
                      label: 'Xbox Companion (PC Windows .exe)',
                      href: XBOX360_URLS.xbox360Companion,
                    })
                  }
                  className="flex items-center justify-between gap-2 w-full rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-100 no-underline transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Download className="h-4 w-4 shrink-0 text-emerald-300" />
                    <span>Xbox Companion (somente PC Windows .exe)</span>
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 opacity-70 shrink-0" />
                </a>
              </div>

              {/* Fluxo Celular */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Fluxo para Celular (Android)</span>
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <a
                    href={XBOX360_URLS.xbox360BadAvatarZip}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="ready-xbox360-badavatar"
                    onClick={(e) =>
                      handleReadyItemClick(e, {
                        type: 'download',
                        label: 'BadAvatar 1.3 (.zip — Xbox Travado / LT)',
                        href: XBOX360_URLS.xbox360BadAvatarZip,
                      })
                    }
                    className="flex items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/12 hover:bg-cyan-500/20 px-3.5 py-2.5 text-xs font-bold text-cyan-100 no-underline transition-colors"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" />
                    <span>Xbox Travado / LT (.zip)</span>
                  </a>

                  <a
                    href={XBOX360_URLS.xbox360AuroraRghZip}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="ready-xbox360-aurora"
                    onClick={(e) =>
                      handleReadyItemClick(e, {
                        type: 'download',
                        label: 'Aurora RGH (.zip — Xbox RGH)',
                        href: XBOX360_URLS.xbox360AuroraRghZip,
                      })
                    }
                    className="flex items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/12 hover:bg-cyan-500/20 px-3.5 py-2.5 text-xs font-bold text-cyan-100 no-underline transition-colors"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" />
                    <span>Xbox RGH (.zip)</span>
                  </a>
                </div>
              </div>

              {/* Area de Acesso aos Jogos */}
              {catalogs.length > 0 && (
                <div className="space-y-2 pt-1 border-t border-slate-800">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <Gamepad2 className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Área de Acesso aos Jogos</span>
                  </p>
                  <div className="grid gap-2">
                    {catalogs.map((cat) => (
                      <Link
                        key={cat.id}
                        to={cat.to}
                        data-testid={`ready-catalog-${cat.id}`}
                        onClick={(e) =>
                          handleReadyItemClick(e, {
                            type: 'catalog',
                            label: cat.title,
                            to: cat.to,
                          })
                        }
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-700 bg-slate-900/75 hover:border-emerald-400/70 px-3.5 py-2.5 text-xs font-bold text-white no-underline transition-colors"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Gamepad2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                          <span>{cat.title}</span>
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <GuideWarningModal
        pendingAction={pendingAction}
        guideUrl={XBOX360_URLS.xbox360Guide}
        onOpenGuide={() => {
          onMarkGuideVisited();
          setPendingAction(null);
        }}
        onProceed={() => setPendingAction(null)}
        onCancel={() => setPendingAction(null)}
      />

      <SupportStrip whatsappSupport={XBOX360_URLS.whatsappSupport} />
    </section>
  );
}

/* ── Entrega 3: Xbox One ou Series S|X ── */
function XboxOneSeriesDeliveryStep() {
  const [showXeniaDirect, setShowXeniaDirect] = useState(false);

  return (
    <section
      data-testid="panel-xboxone-series"
      aria-label="Baixar jogos no Xbox One ou Series"
      className="space-y-5 animate-fade-in"
    >
      <div className="rounded-3xl border border-emerald-400/40 bg-gradient-to-b from-[#13291e] via-[#172133] to-[#131c2e] p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
            <Tv className="h-7 w-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Jogar no Xbox One ou Series
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto leading-relaxed">
            Os jogos rodam pelo <strong>Modo Desenvolvedor</strong> (gratuito e oficial da
            Microsoft). Você instala <strong>uma única vez</strong> usando o celular ou PC no mesmo
            Wi-Fi — depois baixa os <strong>jogos direto no Xbox One/Series</strong> pelo controle!
          </p>
        </div>

        <div className="space-y-3">
          <a
            href={XBOX360_URLS.xboxSeriesGuide}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="cta-xboxseries-guide"
            className="flex flex-col items-center justify-center w-full rounded-2xl bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:from-[#15803d] hover:to-[#16a34a] active:scale-[0.99] text-white py-4 px-6 shadow-[0_8px_28px_rgba(34,197,94,0.35)] transition-all no-underline text-center"
          >
            <span className="inline-flex items-center gap-2.5 font-extrabold text-base sm:text-lg">
              <PlayCircle className="h-5 w-5 shrink-0" />
              <span>COMEÇAR PASSO A PASSO (FOTOS E VÍDEOS)</span>
              <ExternalLink className="h-4 w-4 opacity-80 shrink-0" />
            </span>
            <span className="text-xs font-medium text-emerald-50/90 mt-0.5">
              Siga este guia primeiro · Já tem o aplicativo na hora certa (Xbox Series S|X)
            </span>
          </a>

          <p className="text-center text-xs text-slate-300">
            Seu console é <strong>Xbox One</strong>?{' '}
            <a
              href={XBOX360_URLS.xboxOneGuide}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-emerald-300 hover:text-emerald-200 underline"
            >
              Abrir guia configurado para Xbox One →
            </a>
          </p>
        </div>

        <div className="pt-3 border-t border-white/10 space-y-3">
          <button
            type="button"
            data-testid="toggle-xenia-direct"
            onClick={() => setShowXeniaDirect((prev) => !prev)}
            aria-expanded={showXeniaDirect}
            className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-slate-950/45 hover:bg-slate-900/70 px-4 py-3 text-left transition-colors cursor-pointer"
          >
            <span className="text-xs sm:text-sm font-semibold text-slate-200">
              Já ativou o Modo Desenvolvedor ou veio atualizar o Xenia?
            </span>
            {showXeniaDirect ? (
              <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
            )}
          </button>

          {showXeniaDirect && (
            <div
              data-testid="xenia-direct-content"
              className="rounded-2xl border border-slate-700/80 bg-slate-950/60 p-4 space-y-3 text-center animate-fade-in"
            >
              <a
                href={XBOX360_URLS.xeniaUwp}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="cta-xenia-download"
                className="flex items-center justify-center gap-2 w-full rounded-xl border border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 px-4 py-3 text-sm font-bold text-emerald-100 no-underline transition-colors"
              >
                <Download className="h-4 w-4 shrink-0" />
                <span>Baixar Xenia com Catálogo (xenia-uwp.msixbundle)</span>
              </a>
              <p className="text-xs text-slate-400">
                Não abra no celular/PC — envie para o Xbox pelo Device Portal. Para atualizar,
                envie <strong>por cima</strong> (nunca desinstale).
              </p>
            </div>
          )}
        </div>
      </div>

      <SupportStrip whatsappSupport={XBOX360_URLS.whatsappSupport} />
    </section>
  );
}

/* ── Modo Rapido: Downloads Diretos (para quem ja conhece o sistema) ── */
function DirectDownloadsStep({ catalogs }) {
  return (
    <section
      data-testid="direct-downloads-view"
      aria-label="Downloads diretos e atalhos rápidos"
      className="space-y-5 animate-fade-in"
    >
      <div className="rounded-3xl border border-slate-700/80 bg-[#172133] p-5 sm:p-7 shadow-xl space-y-5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-xl font-extrabold text-white">Downloads Diretos</h2>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-300">
            <Zap className="h-3.5 w-3.5" />
            <span>Acesso Rápido</span>
          </span>
        </div>

        <div className="divide-y divide-slate-800">
          <div className="py-3.5 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Laptop className="h-5 w-5 text-emerald-400 shrink-0" />
              <div>
                <p className="text-sm font-bold text-white">PC / Notebook (Windows)</p>
                <p className="text-xs text-slate-400">Retro Game System · Instalador oficial</p>
              </div>
            </div>
            <a
              href={XBOX360_URLS.pcInstaller}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 no-underline shrink-0 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Baixar para PC (.exe)</span>
            </a>
          </div>

          <div className="py-3.5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Gamepad2 className="h-5 w-5 text-emerald-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">Console Xbox 360</p>
                  <p className="text-xs text-slate-400">Xbox Companion (PC Windows), ZIPs de celular e guia em vídeo</p>
                </div>
              </div>
              <a
                href={XBOX360_URLS.xbox360Companion}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 no-underline shrink-0 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Xbox Companion (PC .exe)</span>
              </a>
            </div>
            <div className="flex flex-wrap gap-2 pl-0 sm:pl-8">
              <a
                href={XBOX360_URLS.xbox360BadAvatarZip}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900/70 hover:border-cyan-400 text-slate-100 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <Download className="h-3 w-3 text-cyan-300" />
                <span>BadAvatar (.zip)</span>
              </a>
              <a
                href={XBOX360_URLS.xbox360AuroraRghZip}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900/70 hover:border-cyan-400 text-slate-100 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <Download className="h-3 w-3 text-cyan-300" />
                <span>Aurora RGH (.zip)</span>
              </a>
              <a
                href={XBOX360_URLS.xbox360Guide}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-emerald-200 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <PlayCircle className="h-3 w-3" />
                <span>Guia Xbox 360</span>
              </a>
            </div>
          </div>

          <div className="py-3.5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Tv className="h-5 w-5 text-emerald-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">Xbox One / Series S|X</p>
                  <p className="text-xs text-slate-400">Novo Xenia com Catálogo Integrado</p>
                </div>
              </div>
              <a
                href={XBOX360_URLS.xeniaUwp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 no-underline shrink-0 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Xenia-UWP (.msixbundle)</span>
              </a>
            </div>
            <div className="flex flex-wrap gap-2 pl-0 sm:pl-8">
              <a
                href={XBOX360_URLS.xboxSeriesGuide}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-emerald-200 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <PlayCircle className="h-3 w-3" />
                <span>Guia Xbox Series</span>
              </a>
              <a
                href={XBOX360_URLS.xboxOneGuide}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-emerald-200 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <PlayCircle className="h-3 w-3" />
                <span>Guia Xbox One</span>
              </a>
            </div>
          </div>

          {catalogs.length > 0 && (
            <div className="py-3.5 space-y-2.5" data-testid="online-catalogs-section">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Catálogos de Jogos (Download Avulso no Navegador)
              </p>
              <div className="flex flex-wrap gap-2">
                {catalogs.map((cat) => (
                  <Link
                    key={cat.id}
                    to={cat.to}
                    data-testid={`catalog-link-${cat.id}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-900/75 hover:border-emerald-400 px-3.5 py-2 text-xs font-bold text-white no-underline transition-colors"
                  >
                    <Gamepad2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>{cat.title}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs text-slate-400">
              <FolderArchive className="h-4 w-4 shrink-0" />
              <span>Acesso legado ao Google Drive (apenas clientes antigos)</span>
            </span>
            <a
              href={XBOX360_URLS.legacyDrive}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-300 hover:text-white underline"
            >
              <span>Abrir pasta antiga</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      <SupportStrip whatsappSupport={XBOX360_URLS.whatsappSupport} />
    </section>
  );
}

export function Xbox360Access({ forceMobile } = {}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const isMobile = typeof forceMobile === 'boolean' ? forceMobile : isMobileUserAgent();

  const [authStatus, setAuthStatus] = useState('loading');
  const [userSystems, setUserSystems] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [boxImgSrc, setBoxImgSrc] = useState(XBOX360_URLS.productBoxImage);
  const [hasVisitedGuide, setHasVisitedGuide] = useState(() =>
    readGuideVisited(GUIDE_VISITED_STORAGE_KEY),
  );

  const [activeView, setActiveView] = useState(() =>
    searchParams.get('modo') === 'direto' ? 'direct' : 'choose',
  );

  const checkEntitlement = useCallback(
    async (isMountedRef = { current: true }) => {
      setAuthStatus('loading');
      setErrorMsg('');

      try {
        const data = await getUserEntitledSystems();
        if (!isMountedRef.current) return;

        const status = classifyXbox360Access({ data });
        if (status === 'authorized') {
          setUserSystems(data.systems || []);
          setAuthStatus('authorized');
        } else if (status === 'denied') {
          setUserSystems(data.systems || []);
          setAuthStatus('denied');
        } else {
          const backendMsg = data?.message || data?.error || 'success: false';
          const userFriendly = 'Não foi possível verificar seus direitos de acesso agora.';
          setErrorMsg(userFriendly);
          setAuthStatus('error');
          logApiError(
            'Xbox360Access.jsx',
            'checkEntitlement',
            new Error(`Falha na consulta de direitos (${backendMsg})`),
            userFriendly,
          );
        }
      } catch (err) {
        if (!isMountedRef.current) return;

        const status = classifyXbox360Access({ error: err });
        if (status === 'login') {
          clearAuth();
          navigate(buildLoginRedirect(location), { replace: true });
          return;
        }

        const userFriendly = 'Falha de conexão ao verificar seu acesso. Tente novamente.';
        setErrorMsg(userFriendly);
        setAuthStatus('error');
        logApiError('Xbox360Access.jsx', 'checkEntitlement', err, userFriendly);
      }
    },
    [location, navigate],
  );

  useEffect(() => {
    const isMountedRef = { current: true };
    checkEntitlement(isMountedRef);
    return () => {
      isMountedRef.current = false;
    };
  }, [checkEntitlement]);

  const entitledCatalogs = useMemo(
    () => getEntitledXbox360Catalogs(userSystems),
    [userSystems],
  );

  const primaryCatalogLink = useMemo(() => {
    return (
      entitledCatalogs.find((c) => c.id === 'xbox360rgh') ||
      entitledCatalogs.find((c) => c.id === 'xbox360') ||
      entitledCatalogs[0] ||
      null
    );
  }, [entitledCatalogs]);

  const openView = (view) => {
    setActiveView(view);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleMarkGuideVisited = () => {
    persistGuideVisited(GUIDE_VISITED_STORAGE_KEY);
    setHasVisitedGuide(true);
  };

  const backLabel = activeView === 'direct' ? 'Voltar para início guiado' : 'Trocar aparelho';

  return (
    <AppLayout hideQuickNav>
      <div className="max-w-2xl mx-auto pb-8">
        <div className="mb-5">
          {authStatus === 'authorized' && activeView !== 'choose' ? (
            <button
              type="button"
              data-testid="btn-back-step"
              onClick={() => openView('choose')}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 text-emerald-400" />
              <span>{backLabel}</span>
            </button>
          ) : (
            <Link
              to="/area-cliente"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white no-underline transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Meus Produtos</span>
            </Link>
          )}
        </div>

        <AccessStatusState
          authStatus={authStatus}
          testIdPrefix="xbox360"
          packageLabel="Plataforma Xbox 360"
          userEmail={user?.email}
          errorMsg={errorMsg}
          onRetry={() => checkEntitlement({ current: true })}
        />

        {authStatus === 'authorized' && (
          <>
            {activeView === 'choose' && (
              <div data-testid="device-chooser-view" className="space-y-6 animate-fade-in">
                <header className="relative overflow-hidden rounded-3xl border border-emerald-400/35 bg-gradient-to-br from-[#10301d] via-[#152232] to-[#0f172a] p-5 sm:p-7 shadow-2xl shadow-black/50">
                  <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-emerald-500/20 blur-3xl" />

                  <div className="relative flex items-center gap-4 sm:gap-6">
                    <img
                      src={boxImgSrc}
                      alt="Coleção Plataforma Xbox 360 com +3.000 Jogos"
                      onError={() => {
                        if (boxImgSrc !== XBOX360_URLS.productBoxFallback) {
                          setBoxImgSrc(XBOX360_URLS.productBoxFallback);
                        }
                      }}
                      className="w-24 sm:w-32 shrink-0 rounded-xl drop-shadow-[0_12px_24px_rgba(0,0,0,0.65)] select-none"
                    />
                    <div className="space-y-2 min-w-0">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 px-3 py-1 text-[11px] sm:text-xs font-extrabold uppercase tracking-wide text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        <span>Acesso Liberado</span>
                      </span>
                      <h1 className="text-xl sm:text-2xl font-extrabold text-white leading-tight">
                        Sistema Xbox 360
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-300">
                        Acesso vitalício ativo
                      </p>
                    </div>
                  </div>
                </header>

                <section aria-labelledby="where-play-heading" className="space-y-3">
                  <h2
                    id="where-play-heading"
                    className="text-lg sm:text-xl font-extrabold text-white text-center"
                  >
                    Onde você vai jogar?
                  </h2>

                  <div className="space-y-3">
                    {XBOX360_DEVICES.map((device) => (
                      <button
                        key={device.id}
                        type="button"
                        data-testid={`device-card-${device.id}`}
                        onClick={() => openView(device.id)}
                        className="group w-full flex items-center justify-between gap-4 rounded-2xl border border-slate-700/90 bg-[#1a2436] hover:border-emerald-400 hover:bg-[#192f28] active:scale-[0.99] p-4 sm:p-5 text-left transition-all shadow-lg shadow-black/30 cursor-pointer"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 group-hover:bg-emerald-500 group-hover:text-slate-950 transition-colors">
                            <DeviceIcon deviceId={device.id} className="h-6 w-6" />
                          </span>
                          <div className="min-w-0">
                            <span className="block text-base sm:text-lg font-extrabold text-white">
                              {device.title}
                            </span>
                            <span className="block text-xs sm:text-sm text-slate-300">
                              {device.subtitle}
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="h-5 w-5 text-emerald-400 shrink-0 group-hover:translate-x-1 transition-transform" />
                      </button>
                    ))}
                  </div>
                </section>

                <div className="pt-4 border-t border-slate-800/90 space-y-3 text-center">
                  <button
                    type="button"
                    data-testid="tab-direct"
                    onClick={() => openView('direct')}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 hover:border-cyan-400/70 hover:bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-200 transition-colors cursor-pointer"
                  >
                    <Zap className="h-4 w-4 text-cyan-400 shrink-0" />
                    <span>Já conhece o sistema? Ir para Downloads Diretos</span>
                  </button>

                  <div className="flex items-center justify-center gap-4 flex-wrap text-xs text-slate-400">
                    {primaryCatalogLink && (
                      <Link
                        to={primaryCatalogLink.to}
                        data-testid="quick-catalog-link"
                        className="inline-flex items-center gap-1 hover:text-emerald-300 transition-colors no-underline text-slate-400"
                      >
                        <Gamepad2 className="h-3.5 w-3.5" />
                        <span>Ver lista de jogos pelo site</span>
                      </Link>
                    )}

                    <a
                      href={XBOX360_URLS.legacyDrive}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="legacy-drive-link"
                      className="inline-flex items-center gap-1 hover:text-slate-200 transition-colors no-underline text-slate-400"
                    >
                      <FolderArchive className="h-3.5 w-3.5" />
                      <span>Acesso legado ao Google Drive</span>
                      <ExternalLink className="h-3 w-3 opacity-75" />
                    </a>
                  </div>
                </div>
              </div>
            )}

            {activeView === 'pc' && (
              <PcDeliveryStep userEmail={user?.email} isMobile={isMobile} />
            )}

            {activeView === 'xbox360' && (
              <Xbox360DeliveryStep
                catalogs={entitledCatalogs}
                hasVisitedGuide={hasVisitedGuide}
                onMarkGuideVisited={handleMarkGuideVisited}
              />
            )}

            {activeView === 'xboxone_series' && <XboxOneSeriesDeliveryStep />}

            {activeView === 'direct' && <DirectDownloadsStep catalogs={entitledCatalogs} />}
          </>
        )}
      </div>
    </AppLayout>
  );
}

export default Xbox360Access;
