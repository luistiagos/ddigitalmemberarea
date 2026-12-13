import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  ExternalLink,
  FolderArchive,
  Gamepad2,
  HardDrive,
  HelpCircle,
  Laptop,
  PlayCircle,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Tv,
  Zap,
} from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/hooks/useAuth';
import { clearAuth, buildLoginRedirect } from '@/utils/auth';
import { logApiError } from '@/utils/logError';
import { getUserEntitledSystems } from '@/services/accessService';
import {
  XBOX360_DEVICES,
  XBOX360_URLS,
  classifyXbox360Access,
  getEntitledXbox360Catalogs,
} from './xbox360Config';

const PREFS_STORAGE_KEY = 'xbox360AccessPrefs';

function readSavedDevice() {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (['pc', 'xbox360', 'xboxone_series'].includes(parsed?.device)) {
      return parsed.device;
    }
  } catch {
    // localStorage indisponivel — segue em memoria
  }
  return null;
}

function saveDevicePref(device) {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ device }));
  } catch {
    // silencioso
  }
}

function DeviceIcon({ deviceId, className = 'h-6 w-6' }) {
  if (deviceId === 'pc') return <Laptop className={className} />;
  if (deviceId === 'xbox360') return <Gamepad2 className={className} />;
  return <Tv className={className} />;
}

function PcPanel({ userEmail }) {
  const [showSmartScreenHelp, setShowSmartScreenHelp] = useState(false);

  return (
    <section
      data-testid="panel-pc"
      aria-label="Instruções para PC ou Notebook Windows"
      className="rounded-2xl border border-emerald-400/35 bg-[#1e293b]/95 p-5 sm:p-7 shadow-xl shadow-slate-950/50 space-y-6 animate-fade-in"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-200">
            <Laptop className="h-3.5 w-3.5" />
            PC ou Notebook (Windows 64 bits)
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white">
            Retro Game System para PC
          </h2>
          <p className="text-sm text-slate-300 max-w-2xl">
            Um único aplicativo oficial já configurado. Você não precisa instalar emulador à parte,
            nem baixar jogos separados: os jogos de <strong>Xbox 360</strong> e do bônus{' '}
            <strong>Xbox Clássico</strong> são baixados dentro do próprio programa na hora em que
            você clicar para jogar.
          </p>
        </div>
      </div>

      {/* CTA principal */}
      <div className="rounded-xl border border-emerald-500/30 bg-slate-900/75 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-bold text-white">Instalador Oficial — Retro Game System</p>
          <p className="text-xs text-slate-300">
            Arquivo leve (Instalar-RetroGameSystem.exe · Windows 64 bits · compatível com controle
            ou teclado)
          </p>
        </div>
        <a
          href={XBOX360_URLS.pcInstaller}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 active:from-emerald-700 active:to-green-700 text-white font-extrabold text-sm px-6 py-3.5 transition-all shrink-0 shadow-lg shadow-emerald-950/40 no-underline"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>Baixar Retro Game System (PC)</span>
        </a>
      </div>

      {/* Passo a passo enxuto em 3 etapas */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-700/80 bg-slate-900/60 p-4 space-y-1.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/20 border border-emerald-400/40 text-xs font-extrabold text-emerald-300">
            1
          </span>
          <h3 className="text-sm font-bold text-white">Baixe e execute o instalador</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Baixe no computador onde você vai jogar, dê dois cliques em{' '}
            <code className="text-emerald-200">Instalar-RetroGameSystem.exe</code> e siga até o
            final.
          </p>
        </div>

        <div className="rounded-xl border border-slate-700/80 bg-slate-900/60 p-4 space-y-1.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/20 border border-emerald-400/40 text-xs font-extrabold text-emerald-300">
            2
          </span>
          <h3 className="text-sm font-bold text-white">Entre com sua conta</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Ao abrir o programa pela 1ª vez, entre com o <strong>mesmo e-mail e senha</strong> desta
            Área de Membros — ou use o <strong>QR Code pelo celular</strong>.
          </p>
          {userEmail && (
            <p
              data-testid="pc-logged-email-hint"
              className="mt-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1.5 text-[11px] text-cyan-100 break-all"
            >
              Seu e-mail de acesso: <strong>{userEmail}</strong>
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-700/80 bg-slate-900/60 p-4 space-y-1.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/20 border border-emerald-400/40 text-xs font-extrabold text-emerald-300">
            3
          </span>
          <h3 className="text-sm font-bold text-white">Escolha o jogo e jogue</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Selecione <strong>Xbox 360</strong> (ou <strong>Xbox Clássico</strong>) e aperte para
            abrir o jogo. Ele baixa automaticamente na primeira vez; depois abre offline.
          </p>
        </div>
      </div>

      {/* Dica recolhivel sobre aviso do Windows (SmartScreen) */}
      <div className="rounded-xl border border-slate-700/70 bg-slate-900/40 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSmartScreenHelp((prev) => !prev)}
          aria-expanded={showSmartScreenHelp}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left text-xs sm:text-sm font-semibold text-slate-200 hover:bg-slate-800/60 transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-amber-400 shrink-0" />
            <span>Apareceu aviso azul do Windows (&ldquo;O Windows protegeu o computador&rdquo;)?</span>
          </span>
          {showSmartScreenHelp ? (
            <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
          )}
        </button>
        {showSmartScreenHelp && (
          <div className="px-4 pb-4 text-xs text-slate-300 space-y-1.5 border-t border-slate-800 pt-3">
            <p>
              Isso é normal porque o aplicativo é distribuído diretamente por nós e não pela
              Microsoft Store.
            </p>
            <p>
              Basta clicar em <strong>Mais informações</strong> e depois em{' '}
              <strong>Executar assim mesmo</strong>. Se o navegador mostrar aviso ao baixar, escolha{' '}
              <strong>Manter</strong>.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function Xbox360ConsolePanel({ hasRghCatalog }) {
  const [showMobileFlow, setShowMobileFlow] = useState(false);

  return (
    <section
      data-testid="panel-xbox360"
      aria-label="Instruções para Console Xbox 360"
      className="rounded-2xl border border-emerald-400/35 bg-[#1e293b]/95 p-5 sm:p-7 shadow-xl shadow-slate-950/50 space-y-6 animate-fade-in"
    >
      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-200">
          <Gamepad2 className="h-3.5 w-3.5" />
          Console Xbox 360 (Bloqueado/Travado, LT ou RGH)
        </span>
        <h2 className="text-xl sm:text-2xl font-extrabold text-white">
          Instalar jogos no seu Xbox 360
        </h2>
        <p className="text-sm text-slate-300 max-w-2xl">
          Funciona em <strong>qualquer Xbox 360</strong>, sem abrir o aparelho e sem gravar DVD. Se
          você tiver qualquer computador ou notebook com Windows (mesmo simples ou antigo), use o{' '}
          <strong>Xbox Companion</strong> — ele prepara o pendrive/HD e baixa os jogos
          automaticamente.
        </p>
      </div>

      {/* Caminho principal: Guia em Video + Xbox Companion */}
      <div className="rounded-xl border border-emerald-500/35 bg-slate-900/75 p-4 sm:p-5 space-y-4">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm sm:text-base font-bold text-white">
              Recomendado: Passo a passo em vídeo + Xbox Companion (PC Windows)
            </h3>
            <p className="text-xs sm:text-sm text-slate-300">
              Não sabe se seu Xbox 360 é Bloqueado, LT ou RGH? O guia em vídeo abaixo começa com um
              vídeo de 1 minuto mostrando como descobrir e te leva direto ao tutorial certo.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <a
            href={XBOX360_URLS.xbox360Guide}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-extrabold text-sm px-5 py-3.5 transition-all shadow-lg shadow-emerald-950/40 no-underline flex-1"
          >
            <PlayCircle className="h-4 w-4 shrink-0" />
            <span>Abrir Guia Interativo em Vídeo</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-80" />
          </a>

          <a
            href={XBOX360_URLS.xbox360Companion}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-100 font-bold text-sm px-5 py-3.5 transition-all no-underline flex-1"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Baixar Xbox Companion (Windows)</span>
          </a>
        </div>

        {/* Atalhos rapidos para quem ja configurou antes */}
        <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center gap-2 text-xs text-slate-300">
          <span className="font-semibold text-slate-200">Já configurou e só quer trocar de jogo?</span>
          <a
            href={XBOX360_URLS.xbox360SwapPendriveGuide}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 hover:border-emerald-400/60 px-2.5 py-1 text-emerald-200 hover:text-white transition-colors no-underline"
          >
            <span>Trocar no Pendrive/HD</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={XBOX360_URLS.xbox360SwapFtpGuide}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 hover:border-emerald-400/60 px-2.5 py-1 text-emerald-200 hover:text-white transition-colors no-underline"
          >
            <span>Trocar pela Rede (FTP)</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Contingencia estrita recolhida por padrao: Sem computador (Celular Android) */}
      <div className="rounded-xl border border-slate-700/80 bg-slate-900/45 overflow-hidden">
        <button
          type="button"
          data-testid="toggle-xbox360-mobile"
          onClick={() => setShowMobileFlow((prev) => !prev)}
          aria-expanded={showMobileFlow}
          className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-slate-800/60 transition-colors"
        >
          <span className="inline-flex items-center gap-2.5">
            <Smartphone className="h-4 w-4 text-cyan-400 shrink-0" />
            <span>
              <span className="block text-sm font-bold text-white">
                Não tenho computador (fazer pelo celular Android)
              </span>
              <span className="block text-xs text-slate-400">
                Use esta opção somente se você realmente não tiver acesso a nenhum PC ou notebook
              </span>
            </span>
          </span>
          {showMobileFlow ? (
            <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
          )}
        </button>

        {showMobileFlow && (
          <div
            data-testid="xbox360-mobile-content"
            className="px-4 pb-5 pt-4 border-t border-slate-800 space-y-4"
          >
            <p className="text-xs sm:text-sm text-slate-300">
              Para instalar pelo celular Android (usando cabo OTG ou Wi-Fi), siga o vídeo no guia
              oficial e baixe o arquivo correspondente ao seu Xbox 360:
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-700 bg-slate-950/60 p-4 space-y-2.5">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    Xbox 360 Bloqueado ou LT
                  </span>
                  <h4 className="text-sm font-bold text-white mt-0.5">Pacote BadAvatar 1.3 (.zip)</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Extrair no pendrive (até 32 GB) pelo celular Android com ZArchiver e cabo OTG.
                  </p>
                </div>
                <a
                  href={XBOX360_URLS.xbox360BadAvatarZip}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full rounded-lg border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-100 font-bold text-xs py-2.5 px-3 transition-colors no-underline"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" />
                  <span>Baixar badavatar-1.3.zip</span>
                </a>
              </div>

              <div className="rounded-xl border border-slate-700 bg-slate-950/60 p-4 space-y-2.5">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    Xbox 360 RGH / JTAG (sem Aurora)
                  </span>
                  <h4 className="text-sm font-bold text-white mt-0.5">Pacote Aurora RGH (.zip)</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Extrair na raiz do pendrive pelo ZArchiver se o seu RGH ainda não abre na Aurora.
                  </p>
                </div>
                <a
                  href={XBOX360_URLS.xbox360AuroraRghZip}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full rounded-lg border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-100 font-bold text-xs py-2.5 px-3 transition-colors no-underline"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" />
                  <span>Baixar aurora-rgh.zip</span>
                </a>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <a
                href={XBOX360_URLS.xbox360Guide}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 px-3.5 py-2 text-xs font-semibold text-white no-underline transition-colors"
              >
                <PlayCircle className="h-3.5 w-3.5 text-emerald-400" />
                <span>Ver vídeo passo a passo pelo celular</span>
              </a>
              <a
                href={XBOX360_URLS.xbox360SwapMobileGuide}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 px-3.5 py-2 text-xs font-semibold text-slate-200 no-underline transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5 text-cyan-300" />
                <span>Trocar ou apagar jogos pelo celular</span>
              </a>
              {hasRghCatalog && (
                <Link
                  to="/acesso/xbox360rgh"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-400/50 px-3.5 py-2 text-xs font-bold text-emerald-200 no-underline transition-colors"
                >
                  <Gamepad2 className="h-3.5 w-3.5" />
                  <span>Abrir Catálogo de Jogos (Xbox 360 RGH)</span>
                </Link>
              )}
            </div>

            <p className="text-[11px] text-slate-400">
              Obs.: o caminho pelo celular requer <strong>Android</strong>. Se você usa iPhone e não
              tem computador, fale com nosso suporte no WhatsApp no rodapé desta página.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function XboxOneSeriesPanel() {
  const [showUsbTip, setShowUsbTip] = useState(false);

  return (
    <section
      data-testid="panel-xboxone-series"
      aria-label="Instruções para Xbox One ou Xbox Series"
      className="rounded-2xl border border-emerald-400/35 bg-[#1e293b]/95 p-5 sm:p-7 shadow-xl shadow-slate-950/50 space-y-6 animate-fade-in"
    >
      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-200">
          <Tv className="h-3.5 w-3.5" />
          Xbox One / One S / One X / Series S / Series X
        </span>
        <h2 className="text-xl sm:text-2xl font-extrabold text-white">
          Novo Xenia com Catálogo Integrado (Modo Desenvolvedor)
        </h2>
        <p className="text-sm text-slate-300 max-w-2xl">
          Usa o <strong>Modo Desenvolvedor gratuito e oficial da Microsoft</strong> — não perde
          garantia e não altera seus jogos ou contas normais. Você usa o celular (Android ou iPhone)
          ou o PC no mesmo Wi-Fi <strong>só uma vez</strong> para instalar o app; depois baixa e
          joga tudo direto na TV usando o controle.
        </p>
      </div>

      {/* CTAs principais */}
      <div className="rounded-xl border border-emerald-500/35 bg-slate-900/75 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <a
            href={XBOX360_URLS.xboxSeriesGuide}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-extrabold text-sm px-5 py-3.5 transition-all shadow-lg shadow-emerald-950/40 no-underline flex-1"
          >
            <PlayCircle className="h-4 w-4 shrink-0" />
            <span>Abrir Guia Passo a Passo (Xbox Series)</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-80" />
          </a>

          <a
            href={XBOX360_URLS.xeniaUwp}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-100 font-bold text-sm px-5 py-3.5 transition-all no-underline flex-1"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Baixar Novo Xenia (xenia-uwp.msixbundle)</span>
          </a>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-xs text-slate-300">
          <span>
            Seu console é um <strong>Xbox One</strong> (Fat, S ou X)?
          </span>
          <a
            href={XBOX360_URLS.xboxOneGuide}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-emerald-300 hover:text-emerald-200 underline"
          >
            <span>Abrir guia configurado para Xbox One</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* 2 avisos de ouro que evitam os principais erros */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-700/80 bg-slate-900/60 p-4 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-cyan-300">
            Não abra no celular ou PC
          </p>
          <p className="text-xs text-slate-300 leading-relaxed">
            O arquivo <code className="text-cyan-200">xenia-uwp.msixbundle</code> (~7,5 MB) não deve
            ser aberto nem extraído no celular/PC — ele é enviado direto para o console pelo Device
            Portal, conforme o guia acima.
          </p>
        </div>

        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>Veio apenas atualizar o Xenia?</span>
          </p>
          <p className="text-xs text-amber-100/90 leading-relaxed">
            Baixe o arquivo novo no botão acima e envie <strong>por cima</strong> no Device Portal.{' '}
            <strong>Nunca desinstale</strong> o Xenia para atualizar, pois desinstalar apaga os
            jogos já baixados na memória do app.
          </p>
        </div>
      </div>

      {/* Opcional USB */}
      <div className="rounded-xl border border-slate-700/70 bg-slate-900/40 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowUsbTip((prev) => !prev)}
          aria-expanded={showUsbTip}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left text-xs sm:text-sm font-semibold text-slate-200 hover:bg-slate-800/60 transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-cyan-400 shrink-0" />
            <span>Opcional: quer salvar os jogos em um Pendrive ou HD externo?</span>
          </span>
          {showUsbTip ? (
            <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
          )}
        </button>
        {showUsbTip && (
          <div className="px-4 pb-4 pt-3 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-300 leading-relaxed">
              Se quiser mais espaço além da memória interna, use o <strong>Xbox Companion</strong>{' '}
              no Windows (opção azul <strong>Xbox One / Series</strong>) para preparar o pendrive ou
              HD externo em NTFS automaticamente.
            </p>
            <a
              href={XBOX360_URLS.xbox360Companion}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 px-3.5 py-2 text-xs font-bold text-cyan-100 shrink-0 no-underline transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Baixar Xbox Companion</span>
            </a>
          </div>
        )}
      </div>
    </section>
  );
}

function DirectDownloadsView({ userEmail, catalogs }) {
  return (
    <section
      data-testid="direct-downloads-view"
      aria-label="Downloads diretos e atalhos rápidos"
      className="space-y-5 animate-fade-in"
    >
      <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-xs sm:text-sm text-cyan-100 flex items-center gap-2.5">
        <Zap className="h-4 w-4 text-cyan-300 shrink-0" />
        <span>
          <strong>Modo Acesso Rápido:</strong> todos os arquivos oficiais, guias e catálogos em 1
          clique, sem precisar passar pelo tutorial.
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {/* PC Windows */}
        <div className="rounded-2xl border border-slate-700/90 bg-[#1e293b]/95 p-5 flex flex-col justify-between gap-4 shadow-lg shadow-slate-950/40">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
              <Laptop className="h-4 w-4" />
              <span>PC / Notebook (Windows)</span>
            </div>
            <h3 className="text-base font-extrabold text-white">Retro Game System</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Instalador oficial para Windows 64 bits. Entre com seu e-mail e senha desta Área de
              Membros{userEmail ? ` (${userEmail})` : ''}.
            </p>
          </div>
          <a
            href={XBOX360_URLS.pcInstaller}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-bold text-xs py-3 px-4 transition-all no-underline"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Instalar-RetroGameSystem.exe</span>
          </a>
        </div>

        {/* Console Xbox 360 */}
        <div className="rounded-2xl border border-slate-700/90 bg-[#1e293b]/95 p-5 flex flex-col justify-between gap-4 shadow-lg shadow-slate-950/40">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
              <Gamepad2 className="h-4 w-4" />
              <span>Console Xbox 360</span>
            </div>
            <h3 className="text-base font-extrabold text-white">Companion & Pacotes Celular</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Use o Companion no PC Windows (recomendado) ou os pacotes ZIP no celular Android via
              cabo OTG.
            </p>
          </div>
          <div className="space-y-2">
            <a
              href={XBOX360_URLS.xbox360Companion}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-bold text-xs py-2.5 px-3 transition-all no-underline"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>Xbox Companion (Windows .exe)</span>
            </a>
            <div className="grid grid-cols-2 gap-2">
              <a
                href={XBOX360_URLS.xbox360BadAvatarZip}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900/70 hover:border-cyan-400/70 text-slate-100 font-semibold text-[11px] py-2 px-2.5 transition-colors no-underline"
                title="Para Xbox 360 Bloqueado ou LT pelo celular"
              >
                <Download className="h-3 w-3 shrink-0 text-cyan-300" />
                <span>BadAvatar (.zip)</span>
              </a>
              <a
                href={XBOX360_URLS.xbox360AuroraRghZip}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900/70 hover:border-cyan-400/70 text-slate-100 font-semibold text-[11px] py-2 px-2.5 transition-colors no-underline"
                title="Para Xbox 360 RGH sem Aurora pelo celular"
              >
                <Download className="h-3 w-3 shrink-0 text-cyan-300" />
                <span>Aurora RGH (.zip)</span>
              </a>
            </div>
            <a
              href={XBOX360_URLS.xbox360Guide}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 w-full rounded-lg border border-slate-700 bg-slate-800/60 hover:bg-slate-800 text-emerald-200 font-semibold text-xs py-2 px-3 transition-colors no-underline"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              <span>Guia Interativo Xbox 360</span>
              <ExternalLink className="h-3 w-3 opacity-80" />
            </a>
          </div>
        </div>

        {/* Xbox One / Series */}
        <div className="rounded-2xl border border-slate-700/90 bg-[#1e293b]/95 p-5 flex flex-col justify-between gap-4 shadow-lg shadow-slate-950/40">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
              <Tv className="h-4 w-4" />
              <span>Xbox One / Series S|X</span>
            </div>
            <h3 className="text-base font-extrabold text-white">Novo Xenia (Catálogo na TV)</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Envie via Device Portal no Modo Desenvolvedor. Para atualizar, instale por cima sem
              desinstalar o app.
            </p>
          </div>
          <div className="space-y-2">
            <a
              href={XBOX360_URLS.xeniaUwp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-bold text-xs py-2.5 px-3 transition-all no-underline"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>xenia-uwp.msixbundle</span>
            </a>
            <div className="grid grid-cols-2 gap-2">
              <a
                href={XBOX360_URLS.xboxSeriesGuide}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-800/60 hover:bg-slate-800 text-emerald-200 font-semibold text-[11px] py-2 px-2 transition-colors no-underline"
              >
                <PlayCircle className="h-3 w-3 shrink-0" />
                <span>Guia Series</span>
              </a>
              <a
                href={XBOX360_URLS.xboxOneGuide}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-800/60 hover:bg-slate-800 text-emerald-200 font-semibold text-[11px] py-2 px-2 transition-colors no-underline"
              >
                <PlayCircle className="h-3 w-3 shrink-0" />
                <span>Guia One</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Atalhos rapidos para catalogos de jogos */}
      {catalogs.length > 0 && (
        <div className="rounded-2xl border border-slate-700/80 bg-[#1e293b]/70 p-4 sm:p-5 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Catálogos de Jogos Online (Download Avulso)
          </h3>
          <div className="flex flex-wrap gap-2.5">
            {catalogs.map((cat) => (
              <Link
                key={cat.id}
                to={cat.to}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-900/80 hover:border-emerald-400/70 hover:bg-slate-900 px-4 py-2.5 text-xs font-bold text-white no-underline transition-all"
              >
                <Gamepad2 className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>{cat.title}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function Xbox360Access() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const detailPanelRef = useRef(null);

  const [authStatus, setAuthStatus] = useState('loading');
  const [userSystems, setUserSystems] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');

  // query param ?modo=direto abre direto no modo rapido; por padrao sempre abre guiado (foco no leigo)
  const initialMode = searchParams.get('modo') === 'direto' ? 'direct' : 'guided';
  const [viewMode, setViewMode] = useState(initialMode);
  const [selectedDevice, setSelectedDevice] = useState(() => readSavedDevice());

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

  const hasRghCatalog = useMemo(
    () => entitledCatalogs.some((c) => c.id === 'xbox360rgh'),
    [entitledCatalogs],
  );

  const handleSelectDevice = (deviceId) => {
    setSelectedDevice(deviceId);
    saveDevicePref(deviceId);
    if (typeof window !== 'undefined' && detailPanelRef.current?.scrollIntoView) {
      setTimeout(() => {
        detailPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }
  };

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-8 pb-8">
        {/* Barra superior de retorno */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Link
            to="/area-cliente"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 hover:border-emerald-400/60 hover:bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-100 no-underline transition-colors"
          >
            <ArrowLeft className="h-4 w-4 text-emerald-400" />
            <span>Voltar para Meus Produtos</span>
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-200">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Acesso Oficial · Plataforma Xbox 360</span>
          </span>
        </div>

        {/* Estado: Carregando */}
        {authStatus === 'loading' && (
          <div
            data-testid="xbox360-loading"
            className="flex flex-col items-center justify-center py-20 text-center space-y-3"
          >
            <RefreshCw className="h-8 w-8 text-emerald-400 animate-spin" />
            <h1 className="text-lg font-bold text-white">Carregando seu acesso Xbox 360...</h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Conferindo os conteúdos liberados na sua conta.
            </p>
          </div>
        )}

        {/* Estado: Erro na consulta de direitos (nunca classificar como acesso negado) */}
        {authStatus === 'error' && (
          <div
            data-testid="xbox360-error"
            className="max-w-lg mx-auto my-10 rounded-2xl border border-red-500/35 bg-red-950/35 p-6 sm:p-8 text-center space-y-4"
          >
            <AlertCircle className="h-11 w-11 text-red-400 mx-auto" />
            <div className="space-y-1.5">
              <h1 className="text-lg font-bold text-white">Não conseguimos carregar seu acesso</h1>
              <p className="text-sm text-slate-300">{errorMsg}</p>
            </div>
            <div className="flex items-center justify-center gap-3 flex-wrap pt-1">
              <button
                type="button"
                onClick={() => checkEntitlement({ current: true })}
                className="inline-flex items-center gap-2 rounded-xl bg-red-500 hover:bg-red-400 text-slate-950 font-bold text-sm px-5 py-2.5 transition-colors"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Tentar novamente</span>
              </button>
              <Link
                to="/area-cliente"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-900/70 hover:bg-slate-800 text-slate-200 font-semibold text-sm px-4 py-2.5 no-underline transition-colors"
              >
                <span>Voltar à Área do Cliente</span>
              </Link>
            </div>
          </div>
        )}

        {/* Estado: Acesso Restrito */}
        {authStatus === 'denied' && (
          <div
            data-testid="xbox360-denied"
            className="max-w-lg mx-auto my-10 rounded-2xl border border-amber-500/35 bg-[#1e293b]/95 p-6 sm:p-8 text-center space-y-4 shadow-xl"
          >
            <ShieldAlert className="h-12 w-12 text-amber-400 mx-auto" />
            <div className="space-y-1.5">
              <h1 className="text-xl font-extrabold text-white">Acesso Restrito</h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                O pacote <strong>Plataforma Xbox 360</strong> ainda não está liberado nesta conta
                {user?.email ? ` (${user.email})` : ''}. Confira se você entrou com o mesmo e-mail
                usado na compra ou volte à Área do Cliente para desbloquear este produto.
              </p>
            </div>
            <Link
              to="/area-cliente"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold text-sm px-6 py-3 no-underline transition-all"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Ir para Meus Produtos</span>
            </Link>
          </div>
        )}

        {/* Estado: Autorizado */}
        {authStatus === 'authorized' && (
          <>
            {/* Hero + Alternador de Modo (Guiado x Downloads Diretos) */}
            <header className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-[#132a1e] via-[#1e293b] to-[#0f172a] p-5 sm:p-8 shadow-xl shadow-slate-950/50 space-y-5">
              <div className="space-y-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  Central de Acesso — Plataforma Xbox 360
                </h1>
                <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
                  Tudo o que você precisa para instalar e jogar no seu aparelho — de forma simples,
                  organizada e sem confusão.
                </p>
              </div>

              {/* Alternador de modo para atender leigo e usuario recorrente */}
              <div
                role="tablist"
                aria-label="Modo de visualização"
                className="inline-flex flex-wrap gap-2 rounded-xl border border-slate-700/80 bg-slate-950/60 p-1.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'guided'}
                  data-testid="tab-guided"
                  onClick={() => setViewMode('guided')}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-bold transition-all ${
                    viewMode === 'guided'
                      ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-950/40'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                  }`}
                >
                  <Compass className="h-4 w-4 shrink-0" />
                  <span>Começar passo a passo</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'direct'}
                  data-testid="tab-direct"
                  onClick={() => setViewMode('direct')}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-bold transition-all ${
                    viewMode === 'direct'
                      ? 'bg-cyan-400 text-slate-950 shadow-md shadow-cyan-950/40'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                  }`}
                >
                  <Zap className="h-4 w-4 shrink-0" />
                  <span>Downloads diretos (já conheço o sistema)</span>
                </button>
              </div>
            </header>

            {/* MODO 1: INICIO GUIADO (LEIGO) */}
            {viewMode === 'guided' && (
              <div className="space-y-6">
                <section aria-labelledby="device-selector-heading" className="space-y-4">
                  <div className="space-y-1">
                    <h2
                      id="device-selector-heading"
                      className="text-lg sm:text-xl font-extrabold text-white"
                    >
                      Passo 1 — Onde você vai jogar?
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-300">
                      Toque no seu aparelho abaixo para ver <strong>apenas</strong> o que você
                      precisa baixar e fazer:
                    </p>
                  </div>

                  <div className="grid gap-4 md:grid-cols-3">
                    {XBOX360_DEVICES.map((device) => {
                      const isSelected = selectedDevice === device.id;
                      return (
                        <button
                          key={device.id}
                          type="button"
                          data-testid={`device-card-${device.id}`}
                          aria-pressed={isSelected}
                          onClick={() => handleSelectDevice(device.id)}
                          className={`group text-left rounded-2xl border p-5 transition-all flex flex-col justify-between gap-4 cursor-pointer ${
                            isSelected
                              ? 'border-emerald-400 bg-emerald-950/40 shadow-lg shadow-emerald-950/40 ring-2 ring-emerald-400/35'
                              : 'border-slate-700/90 bg-[#1e293b]/90 hover:border-emerald-400/60 hover:bg-[#1e293b]'
                          }`}
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${
                                  isSelected
                                    ? 'border-emerald-400/60 bg-emerald-500/25 text-emerald-200'
                                    : 'border-slate-600 bg-slate-900/80 text-emerald-400 group-hover:border-emerald-400/50'
                                }`}
                              >
                                <DeviceIcon deviceId={device.id} className="h-5 w-5" />
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                  isSelected
                                    ? 'bg-emerald-400 text-slate-950'
                                    : 'bg-slate-900/90 border border-slate-700 text-slate-300'
                                }`}
                              >
                                {device.badge}
                              </span>
                            </div>

                            <div className="space-y-1">
                              <h3 className="text-base font-extrabold text-white">
                                {device.title}
                              </h3>
                              <p className="text-xs text-slate-300 leading-relaxed">
                                {device.shortDesc}
                              </p>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-slate-700/60 flex items-center justify-between text-[11px]">
                            <span className="text-slate-400">{device.requirements}</span>
                            <span
                              className={`font-bold shrink-0 ml-2 ${
                                isSelected ? 'text-emerald-300' : 'text-emerald-400'
                              }`}
                            >
                              {isSelected ? 'Selecionado ✓' : 'Escolher →'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Painel exclusivo do aparelho selecionado */}
                <div ref={detailPanelRef}>
                  {!selectedDevice && (
                    <div
                      data-testid="device-empty-prompt"
                      className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-6 text-center text-sm text-slate-300"
                    >
                      Escolha uma das 3 opções acima para liberar o passo a passo e o download certo
                      para o seu aparelho.
                    </div>
                  )}
                  {selectedDevice === 'pc' && <PcPanel userEmail={user?.email} />}
                  {selectedDevice === 'xbox360' && (
                    <Xbox360ConsolePanel hasRghCatalog={hasRghCatalog} />
                  )}
                  {selectedDevice === 'xboxone_series' && <XboxOneSeriesPanel />}
                </div>
              </div>
            )}

            {/* MODO 2: DOWNLOADS DIRETOS (RECORRENTE / EXPERIENTE) */}
            {viewMode === 'direct' && (
              <DirectDownloadsView userEmail={user?.email} catalogs={entitledCatalogs} />
            )}

            {/* SECAO DE CATALOGO ONLINE DE JOGOS (exibida no modo guiado com aviso claro de quando usar) */}
            {viewMode === 'guided' && entitledCatalogs.length > 0 && (
              <section
                data-testid="online-catalogs-section"
                aria-labelledby="online-catalogs-heading"
                className="rounded-2xl border border-slate-700/80 bg-[#1e293b]/75 p-5 sm:p-6 space-y-4"
              >
                <div className="space-y-1.5">
                  <h2
                    id="online-catalogs-heading"
                    className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2"
                  >
                    <Gamepad2 className="h-5 w-5 text-cyan-400" />
                    <span>Catálogo Online de Jogos (Download Avulso)</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    <strong>Dica importante:</strong> se você usa o{' '}
                    <strong>Retro Game System no PC</strong>, o <strong>Xbox Companion</strong> ou o{' '}
                    <strong>Novo Xenia na TV</strong>, <strong>não precisa baixar jogos por aqui</strong>{' '}
                    — os jogos já baixam por dentro do aplicativo! Use os catálogos abaixo apenas se
                    quiser baixar um jogo avulso pelo navegador ou celular.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {entitledCatalogs.map((cat) => (
                    <Link
                      key={cat.id}
                      to={cat.to}
                      data-testid={`catalog-link-${cat.id}`}
                      className="group rounded-xl border border-slate-700 bg-slate-900/75 hover:border-cyan-400/70 hover:bg-slate-900 p-4 flex flex-col justify-between gap-3 no-underline transition-all"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-cyan-500/15 border border-cyan-400/35 px-2.5 py-0.5 text-[10px] font-bold text-cyan-200">
                            {cat.badge}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-400">
                            {cat.approxCount}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-white group-hover:text-cyan-200 transition-colors">
                          {cat.title}
                        </h3>
                        <p className="text-xs text-slate-400 leading-relaxed">{cat.description}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-cyan-300">
                        <span>Abrir catálogo</span>
                        <span>→</span>
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* BLOCO DISCRETO DE ACESSO LEGADO AO GOOGLE DRIVE */}
            <section
              data-testid="legacy-drive-section"
              aria-labelledby="legacy-drive-heading"
              className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <FolderArchive className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h2 id="legacy-drive-heading" className="text-sm font-bold text-slate-200">
                    Acesso Legado ao Google Drive (clientes antigos)
                  </h2>
                  <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
                    Mantivemos a pasta antiga do Google Drive disponível apenas para clientes
                    antigos que já estão acostumados com ela. Para uma instalação muito mais fácil e
                    atualizada, recomendamos usar as opções oficiais acima.
                  </p>
                </div>
              </div>
              <a
                href={XBOX360_URLS.legacyDrive}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="legacy-drive-link"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 hover:bg-slate-800 hover:border-slate-500 px-4 py-2.5 text-xs font-semibold text-slate-200 shrink-0 no-underline transition-colors"
              >
                <span>Abrir Google Drive legado</span>
                <ExternalLink className="h-3.5 w-3.5 opacity-80" />
              </a>
            </section>
          </>
        )}
      </div>
    </AppLayout>
  );
}

export default Xbox360Access;
