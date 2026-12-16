import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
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
  PS2_DEVICES,
  PS2_PC_VIDEOS,
  PS2_SECONDARY_DEVICES,
  PS2_URLS,
  classifyPs2Access,
  getEntitledPs2Catalogs,
  isMobileUserAgent,
} from './ps2Config';

const PAGE_PUBLIC_URL = 'https://digitalmemberarea.digitalstoregames.com/access/ps2';
const GUIDE_VISITED_STORAGE_KEY = 'ps2GuideVisited';

function DeviceIcon({ deviceId, className = 'h-7 w-7' }) {
  if (deviceId === 'pc') return <Laptop className={className} />;
  if (deviceId === 'android') return <Smartphone className={className} />;
  if (deviceId === 'ps2_console') return <Gamepad2 className={className} />;
  return <Tv className={className} />;
}

/* ── Entrega 1: PC ou Notebook (Windows + alternativa Linux/ZIP) ── */
function Ps2PcDeliveryStep({ userEmail, isMobile, catalogs }) {
  const [showAlt, setShowAlt] = useState(false);
  const ps2Catalog = catalogs.find((c) => c.id === 'ps2') || catalogs[0] || null;

  const extraContent = (
    <div className="pt-3 border-t border-white/10 space-y-3">
      <button
        type="button"
        data-testid="toggle-ps2-pc-alt"
        onClick={() => setShowAlt((prev) => !prev)}
        aria-expanded={showAlt}
        className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-slate-950/45 hover:bg-slate-900/70 px-4 py-3 text-left transition-colors cursor-pointer"
      >
        <span className="text-xs sm:text-sm font-semibold text-slate-200">
          Prefere o arquivo .zip sem instalador ou usa Linux?
        </span>
        {showAlt ? (
          <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
        )}
      </button>

      {showAlt && (
        <div
          data-testid="ps2-pc-alt-content"
          className="rounded-2xl border border-slate-700/80 bg-slate-950/60 p-4 space-y-3 animate-fade-in"
        >
          <a
            href={PS2_URLS.pcZip}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="cta-pc-zip-download"
            className="flex items-center justify-between gap-2 w-full rounded-xl border border-emerald-400/40 bg-emerald-500/12 hover:bg-emerald-500/20 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-100 no-underline transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <Download className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>Retro Game System (.zip completo — Windows, ~6,5 GB)</span>
            </span>
            <ExternalLink className="h-3.5 w-3.5 opacity-70 shrink-0" />
          </a>
          <p className="text-xs text-slate-400 leading-relaxed">
            Extraia em uma pasta curta (ex.: <code>C:\RetroGameSystem</code>) e abra o{' '}
            <code>RetroGameSystem.exe</code>.
            {ps2Catalog && (
              <>
                {' '}
                No <strong>Linux</strong>, baixe os jogos avulsos em{' '}
                <Link to={ps2Catalog.to} className="text-sky-300 hover:text-sky-200 underline">
                  {ps2Catalog.title}
                </Link>
                .
              </>
            )}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <PcDeliveryPanel
      userEmail={userEmail}
      isMobile={isMobile}
      installerUrl={PS2_URLS.pcInstaller}
      pagePublicUrl={PAGE_PUBLIC_URL}
      whatsappSupport={PS2_URLS.whatsappSupport}
      videos={PS2_PC_VIDEOS}
      stepThreeText="Escolha o jogo de PS2 que quiser na lista e clique para jogar! Ele baixa na hora e já vem com BIOS pronta."
      extraContent={extraContent}
    />
  );
}

/* ── Entrega 2: Celular / Tablet Android (RetroSystem PS2) ── */
function AndroidDeliveryStep() {
  return (
    <section
      data-testid="panel-android"
      aria-label="Baixar e jogar no Celular Android"
      className="space-y-5 animate-fade-in"
    >
      <div className="rounded-3xl border border-sky-400/40 bg-gradient-to-b from-[#0c234b] via-[#172133] to-[#131c2e] p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/20 border border-sky-400/40 text-sky-300">
            <Smartphone className="h-7 w-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Jogar no Celular Android
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto">
            Baixe o aplicativo exclusivo <strong>RetroSystem PS2</strong>. Ele já vem com tudo
            pronto e configurado — é só instalar, escolher o jogo e jogar!
          </p>
        </div>

        <div className="space-y-2">
          <a
            href={PS2_URLS.androidApk}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="cta-android-apk"
            className="flex items-center justify-center gap-3 w-full rounded-2xl bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:from-[#15803d] hover:to-[#16a34a] active:scale-[0.99] text-white font-extrabold text-base sm:text-lg py-4 px-6 shadow-[0_8px_28px_rgba(34,197,94,0.35)] transition-all no-underline"
          >
            <Download className="h-5 w-5 shrink-0" />
            <span>BAIXAR APP RETROSYSTEM PS2 (.APK)</span>
          </a>
          <p className="text-center text-xs text-slate-400">
            Para celular ou tablet Android 64 bits (4 GB+ de RAM) · Compatível com controle Bluetooth ou touch
          </p>
        </div>

        <ol className="space-y-3 pt-2 border-t border-white/10">
          <li className="flex items-center gap-3.5 rounded-xl bg-slate-950/45 px-4 py-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 text-xs font-extrabold">
              1
            </span>
            <span className="text-sm text-slate-100">
              Baixe e toque no arquivo <strong>.apk</strong> no seu celular Android. Se pedir,
              autorize <strong>&quot;instalar apps desconhecidos&quot;</strong> — é normal e seguro.
            </span>
          </li>

          <li className="flex items-center gap-3.5 rounded-xl bg-slate-950/45 px-4 py-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 text-xs font-extrabold">
              2
            </span>
            <span className="text-sm text-slate-100">
              Abra o app — <strong>não precisa de login nem senha</strong>! Ele já abre direto nos
              jogos com a BIOS pronta.
            </span>
          </li>

          <li className="flex items-center gap-3.5 rounded-xl bg-slate-950/45 px-4 py-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 text-xs font-extrabold">
              3
            </span>
            <span className="text-sm text-slate-100">
              Na aba <strong>Catálogo</strong> (embaixo), escolha o jogo, toque em{' '}
              <strong>Baixar</strong> e depois jogue pela aba <strong>Salvos</strong>.
            </span>
          </li>
        </ol>

        <div
          data-testid="android-tvbox-notice"
          className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-100 leading-relaxed flex items-start gap-2.5"
        >
          <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
          <span>
            <strong>TV Box e Smart TV comum</strong> não suportam PS2 (são 32 bits e recusam a
            instalação). Para jogar na TV, rode no celular ou computador e espelhe na tela.
          </span>
        </div>
      </div>

      <SupportStrip whatsappSupport={PS2_URLS.whatsappSupport} />
    </section>
  );
}

/* ── Entrega 3: Console PlayStation 2 Físico (OPL) ── */
function Ps2ConsoleDeliveryStep({ catalogs, hasVisitedGuide, onMarkGuideVisited }) {
  const [showAlreadyKnow, setShowAlreadyKnow] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  const handleReadyItemClick = (event, item) => {
    if (hasVisitedGuide) {
      return;
    }
    event.preventDefault();
    setPendingAction(item);
  };

  return (
    <section
      data-testid="panel-ps2-console"
      aria-label="Colocar jogos no Console PlayStation 2"
      className="space-y-5 animate-fade-in"
    >
      <div className="rounded-3xl border border-sky-400/40 bg-gradient-to-b from-[#0c234b] via-[#172133] to-[#131c2e] p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
        <div className="text-center space-y-2.5">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/20 border border-sky-400/40 text-sky-300">
            <Gamepad2 className="h-7 w-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Colocar os Jogos no PlayStation 2
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto leading-relaxed">
            Nosso <strong>Guia Passo a Passo</strong> mostra todo o processo em vídeo — seja pelo{' '}
            <strong>computador (PS2 Companion)</strong> ou pelo{' '}
            <strong>celular Android (cabo OTG)</strong> — já com os downloads na hora certa.
          </p>
        </div>

        <a
          href={PS2_URLS.ps2Guide}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="cta-ps2-guide"
          onClick={onMarkGuideVisited}
          className="flex flex-col items-center justify-center w-full rounded-2xl bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:from-[#15803d] hover:to-[#16a34a] active:scale-[0.99] text-white py-4 px-6 shadow-[0_8px_28px_rgba(34,197,94,0.35)] transition-all no-underline text-center"
        >
          <span className="inline-flex items-center gap-2.5 font-extrabold text-base sm:text-lg">
            <PlayCircle className="h-5 w-5 shrink-0" />
            <span>ACESSAR GUIA PASSO A PASSO</span>
            <ExternalLink className="h-4 w-4 opacity-80 shrink-0" />
          </span>
          <span className="text-xs font-medium text-emerald-50/90 mt-0.5">
            Comece aqui · Mostra todo o fluxo em vídeo (PC ou Celular OTG)
          </span>
        </a>

        <p className="text-center text-xs text-slate-400">
          Pré-requisito: seu PlayStation 2 precisa abrir o <strong>OPL</strong> (pelo cartão de memória ou chip).
        </p>

        {/* Secao "Ja conheco" recolhida por padrao */}
        <div className="pt-3 border-t border-white/10 space-y-3">
          <button
            type="button"
            data-testid="toggle-ps2-already-know"
            onClick={() => setShowAlreadyKnow((prev) => !prev)}
            aria-expanded={showAlreadyKnow}
            className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-slate-950/45 hover:bg-slate-900/70 px-4 py-3.5 text-left transition-colors cursor-pointer"
          >
            <div>
              <span className="block text-sm font-bold text-white">Já conheço</span>
              <span className="block text-xs text-slate-400">
                PS2 Companion (PC), catálogo OPL sem CHD (Celular) e lista de jogos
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
              data-testid="ps2-already-know-content"
              className="rounded-2xl border border-slate-700/80 bg-slate-950/60 p-4 sm:p-5 space-y-4 animate-fade-in"
            >
              {/* Fluxo PC */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                  <Laptop className="h-3.5 w-3.5" />
                  <span>Fluxo para PC (Windows)</span>
                </p>
                <a
                  href={PS2_URLS.ps2Companion}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="ready-ps2-companion"
                  onClick={(e) =>
                    handleReadyItemClick(e, {
                      type: 'download',
                      label: 'PS2 Companion (PC Windows .exe)',
                      href: PS2_URLS.ps2Companion,
                    })
                  }
                  className="flex items-center justify-between gap-2 w-full rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-100 no-underline transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Download className="h-4 w-4 shrink-0 text-emerald-300" />
                    <span>PS2 Companion (somente PC Windows .exe)</span>
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 opacity-70 shrink-0" />
                </a>
              </div>

              {/* Area de Acesso aos Jogos (Celular OTG / Download ISO avulso) */}
              {catalogs.length > 0 && (
                <div className="space-y-2 pt-1 border-t border-slate-800">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                    <Gamepad2 className="h-3.5 w-3.5 text-cyan-400" />
                    <span>Área de Acesso aos Jogos (Celular OTG / ISO avulso)</span>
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
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-700 bg-slate-900/75 hover:border-sky-400/70 px-3.5 py-2.5 text-xs font-bold text-white no-underline transition-colors"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Gamepad2 className="h-3.5 w-3.5 text-sky-400 shrink-0" />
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
        guideUrl={PS2_URLS.ps2Guide}
        onOpenGuide={() => {
          onMarkGuideVisited();
          setPendingAction(null);
        }}
        onProceed={() => setPendingAction(null)}
        onCancel={() => setPendingAction(null)}
      />

      <SupportStrip whatsappSupport={PS2_URLS.whatsappSupport} />
    </section>
  );
}

/* ── Entrega 4: Xbox One ou Series S|X (Novo XBSX2) ── */
function XboxOneSeriesPs2DeliveryStep() {
  const [showXbsx2Direct, setShowXbsx2Direct] = useState(false);

  return (
    <section
      data-testid="panel-xboxone-series"
      aria-label="Baixar jogos de PS2 no Xbox One ou Series"
      className="space-y-5 animate-fade-in"
    >
      <div className="rounded-3xl border border-sky-400/40 bg-gradient-to-b from-[#0c234b] via-[#172133] to-[#131c2e] p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/20 border border-sky-400/40 text-sky-300">
            <Tv className="h-7 w-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Jogar PS2 no Xbox One ou Series
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto leading-relaxed">
            Os jogos rodam pelo <strong>Modo Desenvolvedor</strong> (gratuito e oficial da
            Microsoft) no novo <strong>XBSX2</strong> — já com BIOS embutida e catálogo para baixar
            os <strong>jogos direto na TV</strong> pelo controle!
          </p>
        </div>

        <div className="space-y-3">
          <a
            href={PS2_URLS.xboxSeriesPs2Guide}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="cta-xboxseries-ps2-guide"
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
              href={PS2_URLS.xboxOnePs2Guide}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="cta-xboxone-ps2-guide"
              className="font-bold text-emerald-300 hover:text-emerald-200 underline"
            >
              Abrir guia configurado para Xbox One →
            </a>
          </p>
        </div>

        <div className="pt-3 border-t border-white/10 space-y-3">
          <button
            type="button"
            data-testid="toggle-xbsx2-direct"
            onClick={() => setShowXbsx2Direct((prev) => !prev)}
            aria-expanded={showXbsx2Direct}
            className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-slate-950/45 hover:bg-slate-900/70 px-4 py-3 text-left transition-colors cursor-pointer"
          >
            <span className="text-xs sm:text-sm font-semibold text-slate-200">
              Já ativou o Modo Desenvolvedor ou veio atualizar o XBSX2?
            </span>
            {showXbsx2Direct ? (
              <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
            )}
          </button>

          {showXbsx2Direct && (
            <div
              data-testid="xbsx2-direct-content"
              className="rounded-2xl border border-slate-700/80 bg-slate-950/60 p-4 space-y-3 text-center animate-fade-in"
            >
              <div className="grid gap-2.5 sm:grid-cols-2">
                <a
                  href={PS2_URLS.xbsx2Series}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="cta-xbsx2-series-download"
                  className="flex items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 px-3.5 py-3 text-xs sm:text-sm font-bold text-emerald-100 no-underline transition-colors"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  <span>Xbox Series S|X (.msixbundle)</span>
                </a>
                <a
                  href={PS2_URLS.xbsx2One}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="cta-xbsx2-one-download"
                  className="flex items-center justify-center gap-2 rounded-xl border border-sky-400/50 bg-sky-500/15 hover:bg-sky-500/25 px-3.5 py-3 text-xs sm:text-sm font-bold text-sky-100 no-underline transition-colors"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  <span>Xbox One Fat/S/X (.msixbundle)</span>
                </a>
              </div>
              <p className="text-xs text-slate-400">
                Não abra no celular/PC — envie a versão exata do seu modelo para o Xbox pelo Device Portal.
              </p>
            </div>
          )}
        </div>
      </div>

      <SupportStrip whatsappSupport={PS2_URLS.whatsappSupport} />
    </section>
  );
}

/* ── Entrega 5: iPhone / iPad (iOS) ── */
function IosDeliveryStep({ catalogs }) {
  const ps2Catalog = catalogs.find((c) => c.id === 'ps2') || catalogs[0] || null;

  return (
    <section
      data-testid="panel-ios"
      aria-label="Jogar PS2 no iPhone ou iPad"
      className="space-y-5 animate-fade-in"
    >
      <div className="rounded-3xl border border-sky-400/40 bg-gradient-to-b from-[#0c234b] via-[#172133] to-[#131c2e] p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/20 border border-sky-400/40 text-sky-300">
            <Smartphone className="h-7 w-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Jogar PS2 no iPhone ou iPad (iOS)
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto leading-relaxed">
            Siga o <strong>Guia Oficial iOS</strong> para instalar o emulador <strong>Play!</strong>{' '}
            via SideStore (a primeira instalação usa um computador), baixar a BIOS e colocar os jogos.
          </p>
        </div>

        <a
          href={PS2_URLS.iosGuide}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="cta-ios-guide"
          className="flex flex-col items-center justify-center w-full rounded-2xl bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:from-[#15803d] hover:to-[#16a34a] active:scale-[0.99] text-white py-4 px-6 shadow-[0_8px_28px_rgba(34,197,94,0.35)] transition-all no-underline text-center"
        >
          <span className="inline-flex items-center gap-2.5 font-extrabold text-base sm:text-lg">
            <PlayCircle className="h-5 w-5 shrink-0" />
            <span>ABRIR GUIA OFICIAL PARA IPHONE / IPAD</span>
            <ExternalLink className="h-4 w-4 opacity-80 shrink-0" />
          </span>
          <span className="text-xs font-medium text-emerald-50/90 mt-0.5">
            Inclui vídeo da SideStore, BIOS do PS2 e link dos jogos
          </span>
        </a>

        {ps2Catalog && (
          <div className="text-center">
            <Link
              to={ps2Catalog.to}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-sky-200 underline"
            >
              <Gamepad2 className="h-3.5 w-3.5" />
              <span>Abrir catálogo de jogos PS2 no navegador</span>
            </Link>
          </div>
        )}
      </div>

      <SupportStrip whatsappSupport={PS2_URLS.whatsappSupport} />
    </section>
  );
}

/* ── Entrega 6: PS3 Desbloqueado (HEN / CFW / HAN) ── */
function Ps3DeliveryStep({ catalogs }) {
  const isoCatalog = catalogs.find((c) => c.id === 'ps2iso') || catalogs[0] || null;

  return (
    <section
      data-testid="panel-ps3"
      aria-label="Jogar PS2 no PlayStation 3 Desbloqueado"
      className="space-y-5 animate-fade-in"
    >
      <div className="rounded-3xl border border-sky-400/40 bg-gradient-to-b from-[#0c234b] via-[#172133] to-[#131c2e] p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/20 border border-sky-400/40 text-sky-300">
            <Gamepad2 className="h-7 w-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Jogar PS2 no PS3 Desbloqueado
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto leading-relaxed">
            Para consoles <strong>HEN, CFW ou HAN</strong>. Assista ao vídeo passo a passo de como
            preparar a ISO no PS3 ou abra o documento completo.
          </p>
        </div>

        <div className="space-y-3">
          <a
            href={PS2_URLS.ps3Ps2Video}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="cta-ps3-video"
            className="flex flex-col items-center justify-center w-full rounded-2xl bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:from-[#15803d] hover:to-[#16a34a] active:scale-[0.99] text-white py-4 px-6 shadow-[0_8px_28px_rgba(34,197,94,0.35)] transition-all no-underline text-center"
          >
            <span className="inline-flex items-center gap-2.5 font-extrabold text-base sm:text-lg">
              <PlayCircle className="h-5 w-5 shrink-0" />
              <span>ASSISTIR VÍDEO PASSO A PASSO (PS2 NO PS3 HEN)</span>
              <ExternalLink className="h-4 w-4 opacity-80 shrink-0" />
            </span>
          </a>

          <a
            href={PS2_URLS.ps3Guide}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="cta-ps3-guide"
            className="flex items-center justify-center gap-2 w-full rounded-xl border border-slate-600 bg-slate-900/75 hover:border-sky-400 text-slate-100 font-bold text-xs sm:text-sm py-3 px-4 no-underline transition-colors"
          >
            <span>Abrir Guia Completo PS3 Desbloqueado (HEN / CFW / HAN)</span>
            <ExternalLink className="h-3.5 w-3.5 opacity-80 shrink-0" />
          </a>
        </div>

        {isoCatalog && (
          <div className="text-center">
            <Link
              to={isoCatalog.to}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-sky-200 underline"
            >
              <Gamepad2 className="h-3.5 w-3.5" />
              <span>Baixar jogos em formato .iso ({isoCatalog.title})</span>
            </Link>
          </div>
        )}
      </div>

      <SupportStrip whatsappSupport={PS2_URLS.whatsappSupport} />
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
          <div className="py-3.5 first:pt-0 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Laptop className="h-5 w-5 text-sky-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">PC / Notebook (Windows)</p>
                  <p className="text-xs text-slate-400">Retro Game System · Instalador oficial ou .zip</p>
                </div>
              </div>
              <a
                href={PS2_URLS.pcInstaller}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 no-underline shrink-0 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Baixar para PC (.exe)</span>
              </a>
            </div>
            <div className="flex flex-wrap gap-2 pl-0 sm:pl-8">
              <a
                href={PS2_URLS.pcZip}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900/70 hover:border-cyan-400 text-slate-100 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <Download className="h-3 w-3 text-cyan-300" />
                <span>RetroGameSystem (.zip)</span>
              </a>
            </div>
          </div>

          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Smartphone className="h-5 w-5 text-sky-400 shrink-0" />
              <div>
                <p className="text-sm font-bold text-white">Celular / Tablet Android</p>
                <p className="text-xs text-slate-400">RetroSystem PS2 · Exclusivo 64 bits, sem login</p>
              </div>
            </div>
            <a
              href={PS2_URLS.androidApk}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 no-underline shrink-0 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span>RetroSystem PS2 (.apk)</span>
            </a>
          </div>

          <div className="py-3.5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Gamepad2 className="h-5 w-5 text-sky-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">Console PlayStation 2 (OPL)</p>
                  <p className="text-xs text-slate-400">PS2 Companion (PC Windows) e guia em vídeo (PC / Celular OTG)</p>
                </div>
              </div>
              <a
                href={PS2_URLS.ps2Companion}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 no-underline shrink-0 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>PS2 Companion (PC .exe)</span>
              </a>
            </div>
            <div className="flex flex-wrap gap-2 pl-0 sm:pl-8">
              <a
                href={PS2_URLS.ps2Guide}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-emerald-200 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <PlayCircle className="h-3 w-3" />
                <span>Guia PlayStation 2 (OPL)</span>
              </a>
            </div>
          </div>

          <div className="py-3.5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Tv className="h-5 w-5 text-sky-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">Xbox One / Series S|X</p>
                  <p className="text-xs text-slate-400">Novo XBSX2 com Catálogo Integrado e BIOS embutida</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={PS2_URLS.xbsx2Series}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2 no-underline shrink-0 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>XBSX2 Series</span>
                </a>
                <a
                  href={PS2_URLS.xbsx2One}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-400/50 bg-sky-500/15 hover:bg-sky-500/25 text-sky-100 font-bold text-xs px-3.5 py-2 no-underline shrink-0 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>XBSX2 One</span>
                </a>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pl-0 sm:pl-8">
              <a
                href={PS2_URLS.xboxSeriesPs2Guide}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-emerald-200 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <PlayCircle className="h-3 w-3" />
                <span>Guia Xbox Series (PS2)</span>
              </a>
              <a
                href={PS2_URLS.xboxOnePs2Guide}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-emerald-200 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <PlayCircle className="h-3 w-3" />
                <span>Guia Xbox One (PS2)</span>
              </a>
            </div>
          </div>

          <div className="py-3.5 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Outros Aparelhos (Guias Oficiais)
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={PS2_URLS.iosGuide}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-sky-200 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <ExternalLink className="h-3 w-3" />
                <span>Guia iPhone / iPad (iOS)</span>
              </a>
              <a
                href={PS2_URLS.ps3Guide}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-sky-200 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <ExternalLink className="h-3 w-3" />
                <span>Guia PS3 Desbloqueado</span>
              </a>
              <a
                href={PS2_URLS.ps3Ps2Video}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-emerald-200 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <PlayCircle className="h-3 w-3" />
                <span>Vídeo PS2 no PS3 HEN</span>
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
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-900/75 hover:border-sky-400 px-3.5 py-2 text-xs font-bold text-white no-underline transition-colors"
                  >
                    <Gamepad2 className="h-3.5 w-3.5 text-sky-400 shrink-0" />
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
              href={PS2_URLS.legacyDrive}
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

      <SupportStrip whatsappSupport={PS2_URLS.whatsappSupport} />
    </section>
  );
}

export function Ps2Access({ forceMobile } = {}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const isMobile = typeof forceMobile === 'boolean' ? forceMobile : isMobileUserAgent();

  const [authStatus, setAuthStatus] = useState('loading');
  const [userSystems, setUserSystems] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [boxImgSrc, setBoxImgSrc] = useState(PS2_URLS.productBoxImage);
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

        const status = classifyPs2Access({ data });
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
            'Ps2Access.jsx',
            'checkEntitlement',
            new Error(`Falha na consulta de direitos (${backendMsg})`),
            userFriendly,
          );
        }
      } catch (err) {
        if (!isMountedRef.current) return;

        const status = classifyPs2Access({ error: err });
        if (status === 'login') {
          clearAuth();
          navigate(buildLoginRedirect(location), { replace: true });
          return;
        }

        const userFriendly = 'Falha de conexão ao verificar seu acesso. Tente novamente.';
        setErrorMsg(userFriendly);
        setAuthStatus('error');
        logApiError('Ps2Access.jsx', 'checkEntitlement', err, userFriendly);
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
    () => getEntitledPs2Catalogs(userSystems),
    [userSystems],
  );

  const primaryCatalogLink = useMemo(() => {
    return (
      entitledCatalogs.find((c) => c.id === 'ps2') ||
      entitledCatalogs.find((c) => c.id === 'ps2iso') ||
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
              <ArrowLeft className="h-4 w-4 text-sky-400" />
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
          testIdPrefix="ps2"
          packageLabel="Sistema PlayStation 2"
          userEmail={user?.email}
          errorMsg={errorMsg}
          onRetry={() => checkEntitlement({ current: true })}
        />

        {authStatus === 'authorized' && (
          <>
            {activeView === 'choose' && (
              <div data-testid="device-chooser-view" className="space-y-6 animate-fade-in">
                <header className="relative overflow-hidden rounded-3xl border border-sky-400/35 bg-gradient-to-br from-[#0c234b] via-[#152232] to-[#0f172a] p-5 sm:p-7 shadow-2xl shadow-black/50">
                  <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-sky-500/20 blur-3xl" />

                  <div className="relative flex items-center gap-4 sm:gap-6">
                    <img
                      src={boxImgSrc}
                      alt="Coleção Sistema PlayStation 2"
                      onError={() => {
                        if (boxImgSrc !== PS2_URLS.productBoxFallback) {
                          setBoxImgSrc(PS2_URLS.productBoxFallback);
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
                        Sistema PlayStation 2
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
                    {PS2_DEVICES.map((device) => (
                      <button
                        key={device.id}
                        type="button"
                        data-testid={`device-card-${device.id}`}
                        onClick={() => openView(device.id)}
                        className="group w-full flex items-center justify-between gap-4 rounded-2xl border border-slate-700/90 bg-[#1a2436] hover:border-sky-400 hover:bg-[#162742] active:scale-[0.99] p-4 sm:p-5 text-left transition-all shadow-lg shadow-black/30 cursor-pointer"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-500/15 border border-sky-400/35 text-sky-300 group-hover:bg-sky-500 group-hover:text-slate-950 transition-colors">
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
                        <ChevronRight className="h-5 w-5 text-sky-400 shrink-0 group-hover:translate-x-1 transition-transform" />
                      </button>
                    ))}
                  </div>

                  <div className="pt-1 flex items-center justify-center gap-2 flex-wrap text-xs text-slate-400">
                    <span>Outros aparelhos:</span>
                    {PS2_SECONDARY_DEVICES.map((sec) => (
                      <button
                        key={sec.id}
                        type="button"
                        data-testid={`device-card-${sec.id}`}
                        onClick={() => openView(sec.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/60 hover:border-sky-400/70 hover:text-white px-2.5 py-1 text-xs font-semibold text-slate-300 transition-colors cursor-pointer"
                      >
                        <span>{sec.title}</span>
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
                        className="inline-flex items-center gap-1 hover:text-sky-300 transition-colors no-underline text-slate-400"
                      >
                        <Gamepad2 className="h-3.5 w-3.5" />
                        <span>Ver lista de jogos pelo site</span>
                      </Link>
                    )}

                    <a
                      href={PS2_URLS.legacyDrive}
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
              <Ps2PcDeliveryStep
                userEmail={user?.email}
                isMobile={isMobile}
                catalogs={entitledCatalogs}
              />
            )}

            {activeView === 'android' && <AndroidDeliveryStep />}

            {activeView === 'ps2_console' && (
              <Ps2ConsoleDeliveryStep
                catalogs={entitledCatalogs}
                hasVisitedGuide={hasVisitedGuide}
                onMarkGuideVisited={handleMarkGuideVisited}
              />
            )}

            {activeView === 'xboxone_series' && <XboxOneSeriesPs2DeliveryStep />}

            {activeView === 'ios' && <IosDeliveryStep catalogs={entitledCatalogs} />}

            {activeView === 'ps3' && <Ps3DeliveryStep catalogs={entitledCatalogs} />}

            {activeView === 'direct' && <DirectDownloadsStep catalogs={entitledCatalogs} />}
          </>
        )}
      </div>
    </AppLayout>
  );
}

export default Ps2Access;
