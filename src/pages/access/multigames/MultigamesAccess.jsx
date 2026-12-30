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
  FileSpreadsheet,
  Gamepad2,
  Globe,
  HardDrive,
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
  PcDeliveryPanel,
  PcVideoCard,
  SupportStrip,
} from '../components/DeliveryBlocks';
import {
  MULTIGAMES_ANDROID_VIDEO,
  MULTIGAMES_DEVICES,
  MULTIGAMES_PC_VIDEOS,
  MULTIGAMES_SECONDARY_DEVICES,
  MULTIGAMES_TIZEN_VIDEO,
  MULTIGAMES_URLS,
  classifyMultigamesAccess,
  getMultigamesFlags,
  isMobileUserAgent,
} from './multigamesConfig';

const PAGE_PUBLIC_URL = 'https://digitalmemberarea.digitalstoregames.com/access/multigames';

function DeviceIcon({ deviceId, className = 'h-7 w-7' }) {
  if (deviceId === 'pc') return <Laptop className={className} />;
  if (deviceId === 'android') return <Smartphone className={className} />;
  if (deviceId === 'tvbox_smarttv') return <Tv className={className} />;
  if (deviceId === 'xboxone_series') return <Tv className={className} />;
  return <Gamepad2 className={className} />;
}

/* ── Entrega 1: PC ou Notebook (Windows + alternativa .zip / Linux) ── */
function MultigamesPcDeliveryStep({ userEmail, isMobile }) {
  const [showAlt, setShowAlt] = useState(false);

  const extraContent = (
    <div className="pt-3 border-t border-white/10 space-y-3">
      <button
        type="button"
        data-testid="toggle-multigames-pc-alt"
        onClick={() => setShowAlt((prev) => !prev)}
        aria-expanded={showAlt}
        className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-slate-950/45 hover:bg-slate-900/70 px-4 py-3 text-left transition-colors cursor-pointer"
      >
        <span className="text-xs sm:text-sm font-semibold text-slate-200">
          Prefere o arquivo .zip sem instalador ou quer baixar um jogo avulso?
        </span>
        {showAlt ? (
          <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
        )}
      </button>

      {showAlt && (
        <div
          data-testid="multigames-pc-alt-content"
          className="rounded-2xl border border-slate-700/80 bg-slate-950/60 p-4 space-y-3 animate-fade-in"
        >
          <a
            href={MULTIGAMES_URLS.pcZip}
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
            <code>RetroGameSystem.exe</code>. Para baixar jogos avulsos no navegador (ou Linux),
            abra os{' '}
            <Link to="/acesso" className="text-cyan-300 hover:text-cyan-200 underline">
              Sistemas Liberados (/acesso)
            </Link>
            .
          </p>
        </div>
      )}
    </div>
  );

  return (
    <PcDeliveryPanel
      userEmail={userEmail}
      isMobile={isMobile}
      installerUrl={MULTIGAMES_URLS.pcInstaller}
      pagePublicUrl={PAGE_PUBLIC_URL}
      whatsappSupport={MULTIGAMES_URLS.whatsappSupport}
      stepThreeText="Escolha o console e o jogo que quiser na lista e clique para jogar! Os jogos e as BIOS já vêm prontos."
      videos={MULTIGAMES_PC_VIDEOS}
      extraContent={extraContent}
    />
  );
}

/* ── Entrega 2: Celular ou Tablet Android ── */
function MultigamesAndroidDeliveryStep({ hasPs2Access, userEmail }) {
  const [show32Bit, setShow32Bit] = useState(false);
  const [playingVideo, setPlayingVideo] = useState(false);

  return (
    <section
      data-testid="panel-android"
      aria-label="Baixar e jogar no Celular ou Tablet Android"
      className="space-y-5 animate-fade-in"
    >
      <div className="rounded-3xl border border-cyan-400/40 bg-gradient-to-b from-[#13263a] via-[#172133] to-[#131c2e] p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300">
            <Smartphone className="h-7 w-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Jogar no Celular Android
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto">
            Instale o aplicativo <strong>Retro Game System</strong> para jogar todos os clássicos
            (do Atari ao GameCube, 3DS, PS1 e PSP) — já vem tudo pronto!
          </p>
        </div>

        <div className="space-y-2">
          <a
            href={MULTIGAMES_URLS.androidRetroArm64Apk}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="cta-android-retro-arm64"
            className="flex items-center justify-center gap-3 w-full rounded-2xl bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:from-[#15803d] hover:to-[#16a34a] active:scale-[0.99] text-white font-extrabold text-base sm:text-lg py-4 px-6 shadow-[0_8px_28px_rgba(34,197,94,0.35)] transition-all no-underline"
          >
            <Download className="h-5 w-5 shrink-0" />
            <span>BAIXAR RETRO GAME SYSTEM (.APK)</span>
          </a>
          <p className="text-center text-xs text-slate-400">
            Clássicos e Retrôs · Versão 64 bits padrão para celulares e tablets Android
          </p>
        </div>

        <ol className="space-y-3 pt-2 border-t border-white/10">
          <li className="flex items-center gap-3.5 rounded-xl bg-slate-950/45 px-4 py-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 text-xs font-extrabold">
              1
            </span>
            <span className="text-sm text-slate-100">
              Baixe e toque no arquivo <strong>.apk</strong> no seu celular. Se pedir, autorize{' '}
              <strong>&quot;instalar apps desconhecidos&quot;</strong> — é normal e seguro.
            </span>
          </li>

          <li className="flex items-center gap-3.5 rounded-xl bg-slate-950/45 px-4 py-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 text-xs font-extrabold">
              2
            </span>
            <span className="text-sm text-slate-100">
              Abra o app e entre com o <strong>mesmo e-mail e senha desta página</strong> (só na
              primeira vez!)
              {userEmail ? (
                <span
                  data-testid="android-logged-email-hint"
                  className="block text-xs text-cyan-300 mt-0.5"
                >
                  Seu e-mail de acesso: <strong>{userEmail}</strong>
                </span>
              ) : null}
            </span>
          </li>

          <li className="flex items-center gap-3.5 rounded-xl bg-slate-950/45 px-4 py-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 text-xs font-extrabold">
              3
            </span>
            <span className="text-sm text-slate-100">
              Escolha o console em <strong>Sistemas</strong> ou use a lupa <strong>Buscar</strong>,
              toque em <strong>Salvar</strong> e jogue pela aba <strong>Jogos salvos</strong>.
            </span>
          </li>
        </ol>

        <div data-testid="android-tutorial-video" className="pt-2 border-t border-white/10 space-y-3">
          <div className="space-y-0.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
              Tutorial completo em vídeo
            </p>
            <p className="text-xs text-slate-400">
              Assista abaixo do zero até jogar em tela cheia e ativar o Modo HD no celular:
            </p>
          </div>
          <PcVideoCard
            video={MULTIGAMES_ANDROID_VIDEO}
            isPlaying={playingVideo}
            onPlay={() => setPlayingVideo(true)}
          />
        </div>

        {hasPs2Access && (
          <div
            data-testid="android-ps2-section"
            className="rounded-2xl border border-sky-400/40 bg-sky-500/10 p-4 sm:p-5 space-y-3"
          >
            <div className="space-y-1">
              <p className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                PlayStation 2 no Celular (App Separado)
              </p>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                Jogos de <strong>PlayStation 2</strong> rodam em um aplicativo exclusivo (também sem
                login, 64 bits e com 4 GB+ de RAM): o <strong>RetroSystem PS2</strong>.
              </p>
            </div>
            <a
              href={MULTIGAMES_URLS.androidPs2Apk}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="cta-android-ps2-apk"
              className="flex items-center justify-center gap-2 w-full rounded-xl border border-sky-400/50 bg-sky-500/20 hover:bg-sky-500/30 px-4 py-3 text-xs sm:text-sm font-bold text-white no-underline transition-colors"
            >
              <Download className="h-4 w-4 shrink-0 text-sky-300" />
              <span>Baixar RetroSystem PS2 (.apk exclusivo de PS2)</span>
            </a>
          </div>
        )}

        <div className="pt-2 border-t border-white/10 space-y-2.5">
          <button
            type="button"
            data-testid="toggle-android-32bit"
            onClick={() => setShow32Bit((prev) => !prev)}
            aria-expanded={show32Bit}
            className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-slate-950/45 hover:bg-slate-900/70 px-4 py-3 text-left transition-colors cursor-pointer"
          >
            <span className="text-xs sm:text-sm font-semibold text-slate-200">
              Apareceu &quot;app não instalado&quot; ou incompatível no seu aparelho?
            </span>
            {show32Bit ? (
              <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
            )}
          </button>

          {show32Bit && (
            <div
              data-testid="android-32bit-content"
              className="rounded-2xl border border-slate-700/80 bg-slate-950/60 p-4 space-y-2.5 animate-fade-in"
            >
              <a
                href={MULTIGAMES_URLS.androidRetroArmv7Apk}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="cta-android-retro-armv7"
                className="flex items-center justify-center gap-2 w-full rounded-xl border border-cyan-400/45 bg-cyan-500/15 hover:bg-cyan-500/25 px-4 py-3 text-xs sm:text-sm font-bold text-cyan-100 no-underline transition-colors"
              >
                <Download className="h-4 w-4 shrink-0" />
                <span>Baixar Retro Game System 32 bits (armv7 .apk)</span>
              </a>
              <p className="text-xs text-slate-400">
                É o mesmo app dos clássicos para celulares de 32 bits. (Para PS2, não existe versão 32 bits.)
              </p>
            </div>
          )}
        </div>
      </div>

      <SupportStrip whatsappSupport={MULTIGAMES_URLS.whatsappSupport} />
    </section>
  );
}

/* ── Guia compartilhado: Smart TV Samsung (Tizen) pelo navegador ── */
function SamsungTizenBrowserGuide() {
  const [playing, setPlaying] = useState(false);

  return (
    <div
      id="guia-samsung-tizen"
      data-testid="tv-samsung-tizen-guide"
      className="rounded-2xl border border-sky-400/40 bg-slate-950/55 p-4 sm:p-5 space-y-4"
    >
      <div className="space-y-1">
        <span className="inline-block rounded-full border border-sky-400/40 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-sky-300">
          Smart TV Samsung · Sistema Tizen
        </span>
        <h3 className="text-base sm:text-lg font-extrabold text-white">
          Jogar Clássicos pelo Navegador da TV Samsung
        </h3>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          TVs Samsung não usam Android nem Downloader. Basta abrir o aplicativo{' '}
          <strong>Internet</strong> da própria TV em{' '}
          <strong className="text-sky-200">play.digitalstoregames.com</strong> e jogar!
        </p>
      </div>

      <PcVideoCard
        video={MULTIGAMES_TIZEN_VIDEO}
        isPlaying={playing}
        onPlay={() => setPlaying(true)}
      />

      <ol className="space-y-2 text-xs sm:text-sm text-slate-200">
        <li className="rounded-xl bg-slate-900/75 px-3.5 py-2.5">
          <strong className="text-emerald-300">1.</strong> No controle da TV Samsung, aperte{' '}
          <strong>Casinha (Home)</strong> e selecione o app <strong>Internet</strong> (ícone roxo e
          azul — se não aparecer na barra, busque em <strong>APPS</strong> à esquerda).
        </li>
        <li className="rounded-xl bg-slate-900/75 px-3.5 py-2.5">
          <strong className="text-emerald-300">2.</strong> Na barra de endereços lá em cima, digite{' '}
          <strong>https://play.digitalstoregames.com/</strong> e clique na estrela (
          <strong>★</strong>) para salvar nos <strong>Favoritos</strong>.
        </li>
        <li className="rounded-xl bg-slate-900/75 px-3.5 py-2.5">
          <strong className="text-emerald-300">3.</strong> Entre com seu e-mail e senha desta página
          — ou clique em <strong>Entrar com o celular (QR code)</strong> para liberar apontando a
          câmera do celular.
        </li>
        <li className="rounded-xl bg-slate-900/75 px-3.5 py-2.5">
          <strong className="text-emerald-300">4.</strong> Conecte um controle Bluetooth (
          <strong>Configurações → Bluetooth</strong>) ou USB na TV. Para pausar, salvar (
          <strong>Save States</strong>) ou trocar de jogo, aperte <strong>Select + X</strong> (ou{' '}
          <strong>LT / L2 + Analógico Esq.</strong>).
        </li>
      </ol>

      <a
        href={MULTIGAMES_URLS.tizenPlayWeb}
        target="_blank"
        rel="noopener noreferrer"
        data-testid="cta-tizen-play-web"
        className="flex flex-col items-center justify-center w-full rounded-2xl bg-gradient-to-r from-[#0284c7] to-[#0ea5e9] hover:from-[#0369a1] hover:to-[#0284c7] text-white py-3.5 px-5 shadow-[0_6px_22px_rgba(14,165,233,0.28)] transition-all no-underline text-center"
      >
        <span className="inline-flex items-center gap-2 font-extrabold text-sm sm:text-base">
          <PlayCircle className="h-4 w-4 shrink-0" />
          <span>ABRIR PLAY.DIGITALSTOREGAMES.COM</span>
          <ExternalLink className="h-3.5 w-3.5 opacity-80 shrink-0" />
        </span>
        <span className="text-[11px] font-medium text-sky-50/90 mt-0.5">
          Acesse este endereço pelo navegador Internet da TV Samsung (Tizen)
        </span>
      </a>
    </div>
  );
}

/* ── Entrega 3: Smart TV ou TV Box Android ── */
function TvBoxSmartTvDeliveryStep() {
  return (
    <section
      data-testid="panel-tvbox-smarttv"
      aria-label="Instalar na Smart TV ou TV Box"
      className="space-y-5 animate-fade-in"
    >
      <div className="rounded-3xl border border-cyan-400/40 bg-gradient-to-b from-[#13263a] via-[#172133] to-[#131c2e] p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300">
            <Tv className="h-7 w-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Instalar na Smart TV ou TV Box
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto">
            TV Android, Google TV ou Fire TV: jeito mais rápido pelo controle remoto com o
            aplicativo gratuito <strong>Downloader</strong> (ícone laranja)!
          </p>
          <p className="text-xs text-sky-300">
            Sua TV é <strong>Samsung (Tizen)</strong>?{' '}
            <a href="#guia-samsung-tizen" className="font-bold underline hover:text-sky-200">
              Veja o guia em vídeo pelo navegador logo abaixo ↓
            </a>
          </p>
        </div>

        <div
          data-testid="tv-downloader-code-box"
          className="rounded-2xl border border-emerald-400/50 bg-emerald-500/12 p-5 text-center space-y-2"
        >
          <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
            Código do Downloader na TV
          </p>
          <p className="text-4xl font-black tracking-[0.2em] text-white select-all">
            {MULTIGAMES_URLS.tvDownloaderCode}
          </p>
          <p className="text-xs text-slate-200 leading-relaxed">
            Digite este código na barra de endereço do <strong>Downloader</strong> e toque em{' '}
            <strong>Go / Ir</strong> (já baixa a versão 32 bits certa para TV).
          </p>
        </div>

        <ol className="space-y-3 pt-2 border-t border-white/10">
          <li className="flex items-center gap-3.5 rounded-xl bg-slate-950/45 px-4 py-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 text-xs font-extrabold">
              1
            </span>
            <span className="text-sm text-slate-100">
              Na loja da sua TV (Play Store ou Appstore), instale e abra o{' '}
              <strong>Downloader</strong> (by AFTVnews).
            </span>
          </li>

          <li className="flex items-center gap-3.5 rounded-xl bg-slate-950/45 px-4 py-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 text-xs font-extrabold">
              2
            </span>
            <span className="text-sm text-slate-100">
              No campo de endereço do topo, digite <strong>{MULTIGAMES_URLS.tvDownloaderCode}</strong>{' '}
              e aperte <strong>Go</strong>. Depois toque em <strong>Instalar</strong>.
            </span>
          </li>

          <li className="flex items-center gap-3.5 rounded-xl bg-slate-950/45 px-4 py-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 text-xs font-extrabold">
              3
            </span>
            <span className="text-sm text-slate-100">
              Abra o <strong>Retro Game System</strong> — se pedir conta, entre com o{' '}
              <strong>mesmo e-mail e senha desta página</strong> ou use o <strong>QR Code</strong>{' '}
              pelo celular (só na primeira vez).
            </span>
          </li>
        </ol>

        <div className="space-y-2">
          <a
            href={MULTIGAMES_URLS.androidRetroArmv7Apk}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="cta-tvbox-armv7"
            className="flex items-center justify-center gap-2 w-full rounded-xl border border-slate-600 bg-slate-900/75 hover:border-cyan-400 px-4 py-3 text-xs sm:text-sm font-bold text-slate-100 no-underline transition-colors"
          >
            <Download className="h-4 w-4 shrink-0 text-cyan-300" />
            <span>Ou baixar direto pelo navegador da TV (armv7 32 bits .apk)</span>
          </a>
        </div>

        <SamsungTizenBrowserGuide />

        <div
          data-testid="tvbox-hardware-notice"
          className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-100 leading-relaxed flex items-start gap-2.5"
        >
          <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
          <span>
            Smart TV e TV Box comum seguram jogos do <strong>Atari até PS1/N64</strong>. Jogos
            mais pesados (como PS2 e GameCube) rodam no PC ou celular e podem ser espelhados na TV.
          </span>
        </div>
      </div>

      <SupportStrip whatsappSupport={MULTIGAMES_URLS.whatsappSupport} />
    </section>
  );
}

/* ── Entrega 3B: Atalho direto para Smart TV Samsung (Tizen) ── */
function SamsungTizenDeliveryStep() {
  return (
    <section
      data-testid="panel-tv-samsung-tizen"
      aria-label="Jogar na Smart TV Samsung (Tizen)"
      className="space-y-5 animate-fade-in"
    >
      <div className="rounded-3xl border border-sky-400/40 bg-gradient-to-b from-[#13263a] via-[#172133] to-[#131c2e] p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/20 border border-sky-400/40 text-sky-300">
            <Tv className="h-7 w-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Smart TV Samsung (Tizen)
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto">
            Guia em vídeo passo a passo para jogar os clássicos direto pelo navegador da TV, sem
            precisar de TV Box ou Android.
          </p>
        </div>

        <SamsungTizenBrowserGuide />

        <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-100 leading-relaxed flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
          <span>
            Pelo navegador da Smart TV rodam os clássicos do <strong>Atari até PS1/N64</strong>.
            Jogos pesados (PS2, GameCube, Wii) rodam no PC ou celular e podem ser espelhados na TV.
          </span>
        </div>
      </div>

      <SupportStrip whatsappSupport={MULTIGAMES_URLS.whatsappSupport} />
    </section>
  );
}

/* ── Entrega 4: Xbox One ou Series ── */
function MultigamesXboxOneSeriesDeliveryStep({ hasPs2Access, hasXbox360Access }) {
  const [showDevModeRetro, setShowDevModeRetro] = useState(false);

  return (
    <section
      data-testid="panel-xboxone-series"
      aria-label="Jogar no Xbox One ou Series"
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
            Os jogos clássicos (Atari até PS1/N64) rodam{' '}
            <strong>direto pelo navegador do Xbox</strong> — sem precisar ativar Modo Desenvolvedor,
            sem PC e sem pendrive!
          </p>
        </div>

        <div className="space-y-3">
          <a
            href={MULTIGAMES_URLS.xboxPlayWeb}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="cta-xbox-play-web"
            className="flex flex-col items-center justify-center w-full rounded-2xl bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:from-[#15803d] hover:to-[#16a34a] active:scale-[0.99] text-white py-4 px-6 shadow-[0_8px_28px_rgba(34,197,94,0.35)] transition-all no-underline text-center"
          >
            <span className="inline-flex items-center gap-2.5 font-extrabold text-base sm:text-lg">
              <PlayCircle className="h-5 w-5 shrink-0" />
              <span>JOGAR CLÁSSICOS NO NAVEGADOR</span>
              <ExternalLink className="h-4 w-4 opacity-80 shrink-0" />
            </span>
            <span className="text-xs font-medium text-emerald-50/90 mt-0.5">
              Acesse play.digitalstoregames.com no Edge do Xbox
            </span>
          </a>

          <p className="text-center text-xs text-slate-300">
            Quer ver o vídeo explicativo?{' '}
            <a
              href={MULTIGAMES_URLS.xboxBrowserGuide}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="cta-xbox-browser-guide"
              className="font-bold text-emerald-300 hover:text-emerald-200 underline"
            >
              Abrir guia em vídeo do navegador no Xbox →
            </a>
          </p>
        </div>

        {hasPs2Access && (
          <div
            data-testid="xbox-ps2-section"
            className="rounded-2xl border border-sky-400/40 bg-sky-500/10 p-4 space-y-2.5"
          >
            <p className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
              PlayStation 2 no Xbox (Modo Dev + Novo XBSX2)
            </p>
            <p className="text-xs text-slate-200 leading-relaxed">
              Seu pacote inclui PS2! No Xbox One/Series você baixa os jogos de PS2 direto na TV pelo{' '}
              <strong>Novo XBSX2</strong> (BIOS já embutida).
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={MULTIGAMES_URLS.xboxSeriesPs2Guide}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="cta-xbox-series-ps2-guide"
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-500/20 hover:bg-sky-500/30 px-3 py-2 text-xs font-bold text-white no-underline transition-colors"
              >
                <PlayCircle className="h-3.5 w-3.5" />
                <span>Guia Xbox Series (PS2)</span>
              </a>
              <a
                href={MULTIGAMES_URLS.xboxOnePs2Guide}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900/75 hover:border-sky-400 px-3 py-2 text-xs font-bold text-slate-100 no-underline transition-colors"
              >
                <PlayCircle className="h-3.5 w-3.5" />
                <span>Guia Xbox One (PS2)</span>
              </a>
              <a
                href={MULTIGAMES_URLS.xbsx2Series}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="cta-xbox-xbsx2-series"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900/75 hover:border-emerald-400 px-3 py-2 text-xs font-bold text-emerald-200 no-underline transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>XBSX2 Series</span>
              </a>
              <a
                href={MULTIGAMES_URLS.xbsx2One}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="cta-xbox-xbsx2-one"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900/75 hover:border-emerald-400 px-3 py-2 text-xs font-bold text-emerald-200 no-underline transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>XBSX2 One</span>
              </a>
            </div>
          </div>
        )}

        {hasXbox360Access && (
          <div
            data-testid="xbox-xenia-section"
            className="rounded-2xl border border-emerald-400/40 bg-emerald-500/10 p-4 space-y-2.5"
          >
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
              Xbox 360 no Xbox One / Series (Novo Xenia)
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={MULTIGAMES_URLS.xboxSeriesXeniaGuide}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/20 hover:bg-emerald-500/30 px-3 py-2 text-xs font-bold text-white no-underline transition-colors"
              >
                <PlayCircle className="h-3.5 w-3.5" />
                <span>Guia Xbox Series (Xenia)</span>
              </a>
              <a
                href={MULTIGAMES_URLS.xboxOneXeniaGuide}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900/75 hover:border-emerald-400 px-3 py-2 text-xs font-bold text-slate-100 no-underline transition-colors"
              >
                <PlayCircle className="h-3.5 w-3.5" />
                <span>Guia Xbox One (Xenia)</span>
              </a>
              <a
                href={MULTIGAMES_URLS.xeniaUwp}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="cta-xbox-xenia-uwp"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900/75 hover:border-emerald-400 px-3 py-2 text-xs font-bold text-emerald-200 no-underline transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Xenia-UWP (.msixbundle)</span>
              </a>
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-white/10 space-y-3">
          <button
            type="button"
            data-testid="toggle-xbox-dev-retroarch"
            onClick={() => setShowDevModeRetro((prev) => !prev)}
            aria-expanded={showDevModeRetro}
            className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-slate-950/45 hover:bg-slate-900/70 px-4 py-3 text-left transition-colors cursor-pointer"
          >
            <span className="text-xs sm:text-sm font-semibold text-slate-200">
              Prefere usar RetroArch offline pelo Modo Desenvolvedor?
            </span>
            {showDevModeRetro ? (
              <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
            )}
          </button>

          {showDevModeRetro && (
            <div
              data-testid="xbox-dev-retroarch-content"
              className="rounded-2xl border border-slate-700/80 bg-slate-950/60 p-4 space-y-2.5 animate-fade-in"
            >
              <a
                href={MULTIGAMES_URLS.xboxRoms10GbZip}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="cta-xbox-roms10gb"
                className="flex items-center justify-center gap-2 w-full rounded-xl border border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-100 no-underline transition-colors"
              >
                <Download className="h-4 w-4 shrink-0" />
                <span>Baixar Pacote Completo Clássicos (roms10gb.zip)</span>
              </a>
              <a
                href={MULTIGAMES_URLS.xboxRetroarchGuide}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center text-xs font-semibold text-cyan-300 hover:text-cyan-200 underline"
              >
                Ver instruções do RetroArch no Modo Desenvolvedor →
              </a>
            </div>
          )}
        </div>
      </div>

      <SupportStrip whatsappSupport={MULTIGAMES_URLS.whatsappSupport} />
    </section>
  );
}

/* ── Entrega 5: Game Stick (4K / Lite) ── */
function GameStickDeliveryStep() {
  return (
    <section
      data-testid="panel-gamestick"
      aria-label="Colocar jogos no Game Stick"
      className="space-y-5 animate-fade-in"
    >
      <div className="rounded-3xl border border-cyan-400/40 bg-gradient-to-b from-[#13263a] via-[#172133] to-[#131c2e] p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300">
            <HardDrive className="h-7 w-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Colocar Jogos no Game Stick
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto">
            Os jogos vão direto para o <strong>cartão MicroSD</strong> que fica na lateral do Game
            Stick (usando leitor USB + adaptador OTG no celular, ou no PC).
          </p>
        </div>

        <div
          data-testid="gamestick-safety-alert"
          className="rounded-2xl border border-red-400/50 bg-red-500/12 px-4 py-3.5 text-xs sm:text-sm text-red-100 leading-relaxed flex items-start gap-2.5"
        >
          <AlertTriangle className="h-5 w-5 text-red-300 shrink-0 mt-0.5" />
          <span>
            <strong>Atenção:</strong> Game Stick <strong>não instala aplicativo (.apk)</strong> e{' '}
            <strong>NUNCA formate o cartão MicroSD</strong> se o celular ou Windows pedir — formatar
            apaga o sistema do aparelho!
          </span>
        </div>

        <div className="space-y-3">
          <a
            href={MULTIGAMES_URLS.gameStickPackSheet}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="cta-gamestick-pack"
            className="flex flex-col items-center justify-center w-full rounded-2xl bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:from-[#15803d] hover:to-[#16a34a] active:scale-[0.99] text-white py-4 px-6 shadow-[0_8px_28px_rgba(34,197,94,0.35)] transition-all no-underline text-center"
          >
            <span className="inline-flex items-center gap-2.5 font-extrabold text-base sm:text-lg">
              <Download className="h-5 w-5 shrink-0" />
              <span>BAIXAR PACOTE COMPLETO (10 GB)</span>
              <ExternalLink className="h-4 w-4 opacity-80 shrink-0" />
            </span>
            <span className="text-xs font-medium text-emerald-50/90 mt-0.5">
              Escolha a opção &quot;Pacote Completo de Roms (10gb).zip&quot; (Atari até PS1)
            </span>
          </a>

          <Link
            to="/acesso"
            data-testid="cta-gamestick-acesso"
            className="flex items-center justify-center gap-2 w-full rounded-xl border border-slate-600 bg-slate-900/75 hover:border-cyan-400 px-4 py-3 text-xs sm:text-sm font-bold text-slate-100 no-underline transition-colors"
          >
            <Gamepad2 className="h-4 w-4 text-cyan-300 shrink-0" />
            <span>Ou baixar jogos avulsos (até PS1) em Acessar Jogos</span>
          </Link>
        </div>

        <div className="pt-2 border-t border-white/10 space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 text-center">
            Vídeos mostrando como copiar para o cartão
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <a
              href={MULTIGAMES_URLS.gameStickVideoMobile}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="cta-gamestick-video-mobile"
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/75 hover:border-emerald-400 px-3.5 py-2.5 text-xs font-bold text-emerald-200 no-underline transition-colors"
            >
              <PlayCircle className="h-4 w-4 shrink-0" />
              <span>Vídeo pelo Celular (OTG)</span>
            </a>
            <a
              href={MULTIGAMES_URLS.gameStickVideoPc}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="cta-gamestick-video-pc"
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/75 hover:border-emerald-400 px-3.5 py-2.5 text-xs font-bold text-emerald-200 no-underline transition-colors"
            >
              <PlayCircle className="h-4 w-4 shrink-0" />
              <span>Vídeo pelo Computador</span>
            </a>
          </div>
        </div>
      </div>

      <SupportStrip whatsappSupport={MULTIGAMES_URLS.whatsappSupport} />
    </section>
  );
}

/* ── Entrega 6: iPhone / iPad (iOS) ── */
function MultigamesIosDeliveryStep() {
  return (
    <section
      data-testid="panel-ios"
      aria-label="Jogar no iPhone ou iPad"
      className="space-y-5 animate-fade-in"
    >
      <div className="rounded-3xl border border-cyan-400/40 bg-gradient-to-b from-[#13263a] via-[#172133] to-[#131c2e] p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300">
            <Smartphone className="h-7 w-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Jogar no iPhone ou iPad (iOS)
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto leading-relaxed">
            O nosso <strong>Guia Oficial iOS</strong> cobre os jogos de <strong>PlayStation 2</strong>{' '}
            no iPhone/iPad pelo emulador <strong>Play!</strong> via SideStore.
          </p>
        </div>

        <a
          href={MULTIGAMES_URLS.iosGuide}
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
      </div>

      <SupportStrip whatsappSupport={MULTIGAMES_URLS.whatsappSupport} />
    </section>
  );
}

/* ── Entrega 7: PS3 Desbloqueado ── */
function MultigamesPs3DeliveryStep() {
  return (
    <section
      data-testid="panel-ps3"
      aria-label="Jogar no PS3 Desbloqueado"
      className="space-y-5 animate-fade-in"
    >
      <div className="rounded-3xl border border-cyan-400/40 bg-gradient-to-b from-[#13263a] via-[#172133] to-[#131c2e] p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300">
            <Gamepad2 className="h-7 w-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Jogar no PS3 Desbloqueado
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto leading-relaxed">
            Para consoles <strong>HEN, CFW ou HAN</strong> — cobre jogos de PS3, emuladores retrô
            em PKG, RetroArch e jogos de PS2 no PS3.
          </p>
        </div>

        <div className="space-y-3">
          <a
            href={MULTIGAMES_URLS.ps3Guide}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="cta-ps3-guide"
            className="flex flex-col items-center justify-center w-full rounded-2xl bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:from-[#15803d] hover:to-[#16a34a] active:scale-[0.99] text-white py-4 px-6 shadow-[0_8px_28px_rgba(34,197,94,0.35)] transition-all no-underline text-center"
          >
            <span className="inline-flex items-center gap-2.5 font-extrabold text-base sm:text-lg">
              <PlayCircle className="h-5 w-5 shrink-0" />
              <span>ABRIR GUIA PS3 DESBLOQUEADO</span>
              <ExternalLink className="h-4 w-4 opacity-80 shrink-0" />
            </span>
          </a>

          <a
            href={MULTIGAMES_URLS.ps3Ps2Video}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="cta-ps3-video"
            className="flex items-center justify-center gap-2 w-full rounded-xl border border-slate-600 bg-slate-900/75 hover:border-cyan-400 text-slate-100 font-bold text-xs sm:text-sm py-3 px-4 no-underline transition-colors"
          >
            <PlayCircle className="h-4 w-4 shrink-0 text-emerald-300" />
            <span>Assistir vídeo: PS2 no PS3 HEN</span>
          </a>

          <Link
            to="/acesso"
            className="flex items-center justify-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 underline pt-1"
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            <span>Baixar jogos avulsos em Sistemas Liberados (/acesso)</span>
          </Link>
        </div>
      </div>

      <SupportStrip whatsappSupport={MULTIGAMES_URLS.whatsappSupport} />
    </section>
  );
}

/* ── Modo Rapido: Downloads Diretos ── */
function DirectDownloadsStep({ hasPs2Access, hasXbox360Access }) {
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
              <Globe className="h-5 w-5 text-emerald-400 shrink-0" />
              <div>
                <p className="text-sm font-bold text-white">Jogar pelo Navegador (Online)</p>
                <p className="text-xs text-slate-400">
                  Clássicos direto em play.digitalstoregames.com, sem instalar nada
                </p>
              </div>
            </div>
            <a
              href={MULTIGAMES_URLS.playWeb}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="direct-play-web-link"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 no-underline shrink-0 transition-colors"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              <span>Jogar no Navegador</span>
              <ExternalLink className="h-3 w-3 opacity-80" />
            </a>
          </div>

          <div className="py-3.5 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Laptop className="h-5 w-5 text-cyan-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">PC / Notebook (Windows)</p>
                  <p className="text-xs text-slate-400">Retro Game System · Instalador oficial ou .zip</p>
                </div>
              </div>
              <a
                href={MULTIGAMES_URLS.pcInstaller}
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
                href={MULTIGAMES_URLS.pcZip}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900/70 hover:border-cyan-400 text-slate-100 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <Download className="h-3 w-3 text-cyan-300" />
                <span>RetroGameSystem (.zip)</span>
              </a>
            </div>
          </div>

          <div className="py-3.5 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Smartphone className="h-5 w-5 text-cyan-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">Celular Android e Smart TV / TV Box</p>
                  <p className="text-xs text-slate-400">
                    Retro Game System (64 bits, 32 bits / Código Downloader {MULTIGAMES_URLS.tvDownloaderCode})
                  </p>
                </div>
              </div>
              <a
                href={MULTIGAMES_URLS.androidRetroArm64Apk}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 no-underline shrink-0 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Android 64 bits (.apk)</span>
              </a>
            </div>
            <div className="flex flex-wrap gap-2 pl-0 sm:pl-8">
              <a
                href={MULTIGAMES_URLS.androidRetroArmv7Apk}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900/70 hover:border-cyan-400 text-slate-100 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <Download className="h-3 w-3 text-cyan-300" />
                <span>Android / TV 32 bits (armv7 .apk)</span>
              </a>
              {hasPs2Access && (
                <a
                  href={MULTIGAMES_URLS.androidPs2Apk}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/12 hover:border-sky-400 text-sky-100 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
                >
                  <Download className="h-3 w-3 text-sky-300" />
                  <span>RetroSystem PS2 (.apk)</span>
                </a>
              )}
              <a
                href={MULTIGAMES_URLS.tizenPlayWeb}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-sky-200 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <ExternalLink className="h-3 w-3" />
                <span>Smart TV Samsung (Tizen): play.digitalstoregames.com</span>
              </a>
            </div>
          </div>

          <div className="py-3.5 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Tv className="h-5 w-5 text-cyan-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">Xbox One / Series S|X</p>
                  <p className="text-xs text-slate-400">Clássicos no navegador + opcionais</p>
                </div>
              </div>
              <a
                href={MULTIGAMES_URLS.xboxPlayWeb}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 no-underline shrink-0 transition-colors"
              >
                <PlayCircle className="h-3.5 w-3.5" />
                <span>play.digitalstoregames.com</span>
              </a>
            </div>
            <div className="flex flex-wrap gap-2 pl-0 sm:pl-8">
              <a
                href={MULTIGAMES_URLS.xboxBrowserGuide}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-emerald-200 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <PlayCircle className="h-3 w-3" />
                <span>Guia Xbox Navegador</span>
              </a>
              <a
                href={MULTIGAMES_URLS.xboxRoms10GbZip}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900/70 hover:border-cyan-400 text-slate-100 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <Download className="h-3 w-3 text-cyan-300" />
                <span>roms10gb.zip (RetroArch)</span>
              </a>
              {hasPs2Access && (
                <>
                  <a
                    href={MULTIGAMES_URLS.xbsx2Series}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/12 hover:border-sky-400 text-sky-100 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
                  >
                    <Download className="h-3 w-3 text-sky-300" />
                    <span>XBSX2 Series</span>
                  </a>
                  <a
                    href={MULTIGAMES_URLS.xbsx2One}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/12 hover:border-sky-400 text-sky-100 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
                  >
                    <Download className="h-3 w-3 text-sky-300" />
                    <span>XBSX2 One</span>
                  </a>
                </>
              )}
              {hasXbox360Access && (
                <a
                  href={MULTIGAMES_URLS.xeniaUwp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/12 hover:border-emerald-400 text-emerald-100 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
                >
                  <Download className="h-3 w-3 text-emerald-300" />
                  <span>Xenia-UWP (.msixbundle)</span>
                </a>
              )}
            </div>
          </div>

          <div className="py-3.5 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <HardDrive className="h-5 w-5 text-cyan-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">Game Stick &amp; Outros Guias</p>
                  <p className="text-xs text-slate-400">Pacote 10 GB MicroSD, iPhone (iOS) e PS3</p>
                </div>
              </div>
              <a
                href={MULTIGAMES_URLS.gameStickPackSheet}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600 bg-slate-900/75 hover:border-cyan-400 text-white font-bold text-xs px-4 py-2.5 no-underline shrink-0 transition-colors"
              >
                <Download className="h-3.5 w-3.5 text-cyan-300" />
                <span>Pacote 10 GB (Game Stick)</span>
              </a>
            </div>
            <div className="flex flex-wrap gap-2 pl-0 sm:pl-8">
              <a
                href={MULTIGAMES_URLS.iosGuide}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-sky-200 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <ExternalLink className="h-3 w-3" />
                <span>Guia iPhone / iPad (iOS)</span>
              </a>
              <a
                href={MULTIGAMES_URLS.ps3Guide}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-sky-200 text-xs font-semibold px-3 py-1.5 no-underline transition-colors"
              >
                <ExternalLink className="h-3 w-3" />
                <span>Guia PS3 Desbloqueado</span>
              </a>
            </div>
          </div>

          <div className="py-3.5 space-y-2.5" data-testid="online-catalogs-section">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Acesso Direto aos ROMs (Download Avulso no Navegador)
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/acesso"
                data-testid="catalog-link-hub"
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-500/15 hover:bg-cyan-500/25 px-4 py-2.5 text-xs font-bold text-white no-underline transition-colors"
              >
                <Gamepad2 className="h-4 w-4 text-white shrink-0" />
                <span>Acessar Todos os ROMs por Console (/acesso)</span>
              </Link>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs text-slate-400">
              <FileSpreadsheet className="h-4 w-4 shrink-0" />
              <span>Acesso legado à Planilha Oficial (apenas clientes antigos)</span>
            </span>
            <a
              href={MULTIGAMES_URLS.legacySheet}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-300 hover:text-white underline"
            >
              <span>Abrir planilha antiga</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      <SupportStrip whatsappSupport={MULTIGAMES_URLS.whatsappSupport} />
    </section>
  );
}

export function MultigamesAccess({ forceMobile } = {}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const isMobile = typeof forceMobile === 'boolean' ? forceMobile : isMobileUserAgent();

  const [authStatus, setAuthStatus] = useState('loading');
  const [userSystems, setUserSystems] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [boxImgSrc, setBoxImgSrc] = useState(MULTIGAMES_URLS.productBoxImage);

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

        const status = classifyMultigamesAccess({ data });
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
            'MultigamesAccess.jsx',
            'checkEntitlement',
            new Error(`Falha na consulta de direitos (${backendMsg})`),
            userFriendly,
          );
        }
      } catch (err) {
        if (!isMountedRef.current) return;

        const status = classifyMultigamesAccess({ error: err });
        if (status === 'login') {
          clearAuth();
          navigate(buildLoginRedirect(location), { replace: true });
          return;
        }

        const userFriendly = 'Falha de conexão ao verificar seu acesso. Tente novamente.';
        setErrorMsg(userFriendly);
        setAuthStatus('error');
        logApiError('MultigamesAccess.jsx', 'checkEntitlement', err, userFriendly);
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

  const { hasPs2Access, hasXbox360Access } = useMemo(
    () => getMultigamesFlags(userSystems),
    [userSystems],
  );

  const openView = (view) => {
    setActiveView(view);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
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
              <ArrowLeft className="h-4 w-4 text-cyan-400" />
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
          testIdPrefix="multigames"
          packageLabel="Sistema Multigames"
          userEmail={user?.email}
          errorMsg={errorMsg}
          onRetry={() => checkEntitlement({ current: true })}
        />

        {authStatus === 'authorized' && (
          <>
            {activeView === 'choose' && (
              <div data-testid="device-chooser-view" className="space-y-6 animate-fade-in">
                <header className="relative overflow-hidden rounded-3xl border border-cyan-400/35 bg-gradient-to-br from-[#10283d] via-[#152232] to-[#0f172a] p-5 sm:p-7 shadow-2xl shadow-black/50">
                  <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-cyan-500/20 blur-3xl" />

                  <div className="relative flex items-center gap-4 sm:gap-6">
                    <img
                      src={boxImgSrc}
                      alt="Coleção Sistema Multigames"
                      onError={() => {
                        if (boxImgSrc !== MULTIGAMES_URLS.productBoxFallback) {
                          setBoxImgSrc(MULTIGAMES_URLS.productBoxFallback);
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
                        Sistema Multigames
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
                    {MULTIGAMES_DEVICES.map((device) => (
                      <button
                        key={device.id}
                        type="button"
                        data-testid={`device-card-${device.id}`}
                        onClick={() => openView(device.id)}
                        className="group w-full flex items-center justify-between gap-4 rounded-2xl border border-slate-700/90 bg-[#1a2436] hover:border-cyan-400 hover:bg-[#172b40] active:scale-[0.99] p-4 sm:p-5 text-left transition-all shadow-lg shadow-black/30 cursor-pointer"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 group-hover:bg-cyan-500 group-hover:text-slate-950 transition-colors">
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
                        <ChevronRight className="h-5 w-5 text-cyan-400 shrink-0 group-hover:translate-x-1 transition-transform" />
                      </button>
                    ))}
                  </div>

                  <div className="pt-1 flex items-center justify-center gap-2 flex-wrap text-xs text-slate-400">
                    <span>Outros aparelhos:</span>
                    {MULTIGAMES_SECONDARY_DEVICES.map((sec) => (
                      <button
                        key={sec.id}
                        type="button"
                        data-testid={`device-card-${sec.id}`}
                        onClick={() => openView(sec.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/60 hover:border-cyan-400/70 hover:text-white px-2.5 py-1 text-xs font-semibold text-slate-300 transition-colors cursor-pointer"
                      >
                        <span>{sec.title}</span>
                      </button>
                    ))}
                  </div>
                </section>

                <section
                  aria-labelledby="direct-access-heading"
                  data-testid="chooser-direct-access-section"
                  className="pt-2 space-y-3"
                >
                  <h2
                    id="direct-access-heading"
                    className="text-xs font-extrabold uppercase tracking-wider text-slate-400 text-center"
                  >
                    Acesso Direto pelo Site (sem instalar aplicativo)
                  </h2>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <a
                      href={MULTIGAMES_URLS.playWeb}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="quick-play-web-link"
                      className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/40 bg-[#13291e]/85 hover:border-emerald-300 hover:bg-[#163325] p-4 text-left no-underline transition-all shadow-lg shadow-black/25"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 group-hover:bg-emerald-500 group-hover:text-slate-950 transition-colors">
                          <Globe className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <span className="block text-sm sm:text-base font-extrabold text-white leading-tight">
                            Jogar pelo Navegador
                          </span>
                          <span className="block text-xs text-emerald-200/90 truncate">
                            play.digitalstoregames.com
                          </span>
                        </div>
                      </div>
                      <ExternalLink className="h-4 w-4 text-emerald-300 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                    </a>

                    <Link
                      to="/acesso"
                      data-testid="quick-catalog-link"
                      className="group flex items-center justify-between gap-3 rounded-2xl border border-cyan-400/40 bg-[#10283d]/85 hover:border-cyan-300 hover:bg-[#14334d] p-4 text-left no-underline transition-all shadow-lg shadow-black/25"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-500/25 border border-cyan-400/45 text-white">
                          <Gamepad2 className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <span className="block text-sm sm:text-base font-extrabold text-white leading-tight">
                            Acesso Direto aos ROMs
                          </span>
                          <span className="block text-xs text-slate-200/90 truncate">
                            Baixar jogos por console (/acesso)
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-white shrink-0 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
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
                    <a
                      href={MULTIGAMES_URLS.legacySheet}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="legacy-sheet-link"
                      className="inline-flex items-center gap-1 hover:text-slate-200 transition-colors no-underline text-slate-400"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      <span>Acesso legado à Planilha Oficial</span>
                      <ExternalLink className="h-3 w-3 opacity-75" />
                    </a>
                  </div>
                </div>
              </div>
            )}

            {activeView === 'pc' && (
              <MultigamesPcDeliveryStep userEmail={user?.email} isMobile={isMobile} />
            )}

            {activeView === 'android' && (
              <MultigamesAndroidDeliveryStep
                hasPs2Access={hasPs2Access}
                userEmail={user?.email}
              />
            )}

            {activeView === 'tvbox_smarttv' && <TvBoxSmartTvDeliveryStep />}

            {activeView === 'tv_samsung_tizen' && <SamsungTizenDeliveryStep />}

            {activeView === 'xboxone_series' && (
              <MultigamesXboxOneSeriesDeliveryStep
                hasPs2Access={hasPs2Access}
                hasXbox360Access={hasXbox360Access}
              />
            )}

            {activeView === 'gamestick' && <GameStickDeliveryStep />}

            {activeView === 'ios' && <MultigamesIosDeliveryStep />}

            {activeView === 'ps3' && <MultigamesPs3DeliveryStep />}

            {activeView === 'direct' && (
              <DirectDownloadsStep
                hasPs2Access={hasPs2Access}
                hasXbox360Access={hasXbox360Access}
              />
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}

export default MultigamesAccess;
