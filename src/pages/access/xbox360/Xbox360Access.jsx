import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  FolderArchive,
  Gamepad2,
  HelpCircle,
  Laptop,
  MessageCircle,
  PlayCircle,
  RefreshCw,
  ShieldAlert,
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
  XBOX360_DEVICES,
  XBOX360_URLS,
  classifyXbox360Access,
  getEntitledXbox360Catalogs,
} from './xbox360Config';

function DeviceIcon({ deviceId, className = 'h-7 w-7' }) {
  if (deviceId === 'pc') return <Laptop className={className} />;
  if (deviceId === 'xbox360') return <Gamepad2 className={className} />;
  return <Tv className={className} />;
}

function SupportStrip() {
  return (
    <div className="pt-2 flex items-center justify-center">
      <a
        href={XBOX360_URLS.whatsappSupport}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-300 hover:text-emerald-300 transition-colors no-underline"
      >
        <MessageCircle className="h-4 w-4 text-emerald-400 shrink-0" />
        <span>Travou em algum passo? Fale com nosso suporte no WhatsApp</span>
      </a>
    </div>
  );
}

/* ── Entrega 1: PC ou Notebook (Windows) ── */
function PcDeliveryStep({ userEmail, onBack }) {
  const [copied, setCopied] = useState(false);
  const [showWindowsTip, setShowWindowsTip] = useState(false);

  const handleCopyEmail = () => {
    if (!userEmail) return;
    try {
      navigator.clipboard?.writeText(userEmail);
    } catch {
      // fallback silencioso
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section
      data-testid="panel-pc"
      aria-label="Baixar e jogar no PC ou Notebook"
      className="space-y-5 animate-fade-in"
    >
      <button
        type="button"
        data-testid="btn-change-device"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4 text-emerald-400" />
        <span>Trocar aparelho</span>
      </button>

      <div className="rounded-3xl border border-emerald-400/40 bg-gradient-to-b from-[#13291e] via-[#172133] to-[#131c2e] p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
            <Laptop className="h-7 w-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Jogar no PC ou Notebook
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto">
            Baixe o aplicativo abaixo. Os <strong>+3.000 jogos</strong> já estão dentro dele — é só
            escolher e jogar.
          </p>
        </div>

        {/* Botao gigante unico */}
        <div className="space-y-2">
          <a
            href={XBOX360_URLS.pcInstaller}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="cta-pc-download"
            className="flex items-center justify-center gap-3 w-full rounded-2xl bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:from-[#15803d] hover:to-[#16a34a] active:scale-[0.99] text-white font-extrabold text-base sm:text-lg py-4 px-6 shadow-[0_8px_28px_rgba(34,197,94,0.35)] transition-all no-underline"
          >
            <Download className="h-5 w-5 shrink-0" />
            <span>BAIXAR APLICATIVO DOS JOGOS</span>
          </a>
          <p className="text-center text-xs text-slate-400">
            Para Windows · Funciona com controle ou teclado
          </p>
        </div>

        {/* 3 linhas curtas (sem parede de texto) */}
        <ol className="space-y-3 pt-2 border-t border-white/10">
          <li className="flex items-center gap-3.5 rounded-xl bg-slate-950/45 px-4 py-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 text-xs font-extrabold">
              1
            </span>
            <span className="text-sm text-slate-100">
              Abra o arquivo baixado no seu PC e conclua a instalação.
            </span>
          </li>

          <li className="flex items-start sm:items-center justify-between gap-3 rounded-xl bg-slate-950/45 px-4 py-3 flex-wrap">
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 text-xs font-extrabold">
                2
              </span>
              <span className="text-sm text-slate-100">
                Entre no app com o mesmo e-mail e senha desta página
                {userEmail && (
                  <span
                    data-testid="pc-logged-email-hint"
                    className="block text-xs text-emerald-300 font-semibold mt-0.5 break-all"
                  >
                    {userEmail}
                  </span>
                )}
              </span>
            </div>
            {userEmail && (
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-3 py-1.5 text-xs font-bold text-emerald-200 transition-colors shrink-0 cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copiado!' : 'Copiar e-mail'}</span>
              </button>
            )}
          </li>

          <li className="flex items-center gap-3.5 rounded-xl bg-slate-950/45 px-4 py-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 text-xs font-extrabold">
              3
            </span>
            <span className="text-sm text-slate-100">
              Escolha o jogo que quiser na lista e clique para jogar!
            </span>
          </li>
        </ol>

        {/* Ajuda minima recolhida para aviso azul do Windows */}
        <div className="text-center pt-1">
          <button
            type="button"
            onClick={() => setShowWindowsTip((prev) => !prev)}
            aria-expanded={showWindowsTip}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5 text-amber-400" />
            <span>Apareceu aviso azul do Windows ao abrir?</span>
            {showWindowsTip ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
          {showWindowsTip && (
            <p className="mt-2.5 rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-xs text-slate-200 max-w-md mx-auto">
              É normal! Clique em <strong>Mais informações</strong> e depois em{' '}
              <strong>Executar assim mesmo</strong>.
            </p>
          )}
        </div>
      </div>

      <SupportStrip />
    </section>
  );
}

/* ── Entrega 2: Console Xbox 360 ── */
function Xbox360DeliveryStep({ hasRghCatalog, onBack }) {
  const [showMobileFlow, setShowMobileFlow] = useState(false);

  return (
    <section
      data-testid="panel-xbox360"
      aria-label="Colocar jogos no Console Xbox 360"
      className="space-y-5 animate-fade-in"
    >
      <button
        type="button"
        data-testid="btn-change-device"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4 text-emerald-400" />
        <span>Trocar aparelho</span>
      </button>

      <div className="rounded-3xl border border-emerald-400/40 bg-gradient-to-b from-[#13291e] via-[#172133] to-[#131c2e] p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
            <Gamepad2 className="h-7 w-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Colocar os Jogos no Xbox 360
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto">
            Funciona em <strong>qualquer Xbox 360</strong> (travado ou destravado). Assista ao
            vídeo curto abaixo e siga junto:
          </p>
        </div>

        {/* 2 botoes limpos e obvios */}
        <div className="space-y-3">
          <a
            href={XBOX360_URLS.xbox360Guide}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="cta-xbox360-guide"
            className="flex flex-col items-center justify-center w-full rounded-2xl bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:from-[#15803d] hover:to-[#16a34a] active:scale-[0.99] text-white py-4 px-6 shadow-[0_8px_28px_rgba(34,197,94,0.35)] transition-all no-underline text-center"
          >
            <span className="inline-flex items-center gap-2.5 font-extrabold text-base sm:text-lg">
              <PlayCircle className="h-5 w-5 shrink-0" />
              <span>VER PASSO A PASSO EM VÍDEO</span>
              <ExternalLink className="h-4 w-4 opacity-80 shrink-0" />
            </span>
            <span className="text-xs font-medium text-emerald-50/90 mt-0.5">
              Comece aqui · Mostra tudo do zero em poucos minutos
            </span>
          </a>

          <a
            href={XBOX360_URLS.xbox360Companion}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="cta-xbox360-companion"
            className="flex flex-col items-center justify-center w-full rounded-2xl border border-emerald-400/45 bg-emerald-500/12 hover:bg-emerald-500/20 text-white py-3.5 px-6 transition-all no-underline text-center"
          >
            <span className="inline-flex items-center gap-2 font-bold text-sm sm:text-base text-emerald-100">
              <Download className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>Baixar Programa para o PC (Xbox Companion)</span>
            </span>
            <span className="text-xs text-slate-300 mt-0.5">
              Prepara o pendrive e baixa os jogos para o seu Xbox 360
            </span>
          </a>
        </div>

        {/* Opcao recolhida para quem NAO tem computador (sem poluir quem tem PC) */}
        <div className="pt-3 border-t border-white/10 space-y-3">
          <button
            type="button"
            data-testid="toggle-xbox360-mobile"
            onClick={() => setShowMobileFlow((prev) => !prev)}
            aria-expanded={showMobileFlow}
            className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-slate-950/45 hover:bg-slate-900/70 px-4 py-3 text-left transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-200">
              <Smartphone className="h-4 w-4 text-cyan-400 shrink-0" />
              <span>Não tenho computador (fazer pelo celular Android)</span>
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
              className="rounded-2xl border border-slate-700/80 bg-slate-950/60 p-4 space-y-3 animate-fade-in"
            >
              <p className="text-xs text-slate-300">
                Assista ao vídeo pelo celular no guia acima e baixe o arquivo do seu console:
              </p>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <a
                  href={XBOX360_URLS.xbox360BadAvatarZip}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/12 hover:bg-cyan-500/20 px-4 py-3 text-xs font-bold text-cyan-100 no-underline transition-colors"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  <span>Xbox Travado / LT (.zip)</span>
                </a>

                <a
                  href={XBOX360_URLS.xbox360AuroraRghZip}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/12 hover:bg-cyan-500/20 px-4 py-3 text-xs font-bold text-cyan-100 no-underline transition-colors"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  <span>Xbox RGH (.zip)</span>
                </a>
              </div>

              {hasRghCatalog && (
                <Link
                  to="/acesso/xbox360rgh"
                  className="flex items-center justify-center gap-2 w-full rounded-xl border border-emerald-400/45 bg-emerald-500/15 hover:bg-emerald-500/25 px-4 py-2.5 text-xs font-bold text-emerald-200 no-underline transition-colors"
                >
                  <Gamepad2 className="h-4 w-4 shrink-0" />
                  <span>Abrir Lista de Jogos para Baixar no Celular</span>
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      <SupportStrip />
    </section>
  );
}

/* ── Entrega 3: Xbox One ou Series S|X ── */
function XboxOneSeriesDeliveryStep({ onBack }) {
  return (
    <section
      data-testid="panel-xboxone-series"
      aria-label="Baixar jogos no Xbox One ou Series"
      className="space-y-5 animate-fade-in"
    >
      <button
        type="button"
        data-testid="btn-change-device"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4 text-emerald-400" />
        <span>Trocar aparelho</span>
      </button>

      <div className="rounded-3xl border border-emerald-400/40 bg-gradient-to-b from-[#13291e] via-[#172133] to-[#131c2e] p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
            <Tv className="h-7 w-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Jogar no Xbox One ou Series
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto">
            Instale uma única vez usando celular ou PC. Depois você baixa os{' '}
            <strong>+3.000 jogos direto na TV</strong> pelo controle!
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
              <span>ABRIR PASSO A PASSO COM FOTOS E VÍDEOS</span>
              <ExternalLink className="h-4 w-4 opacity-80 shrink-0" />
            </span>
            <span className="text-xs font-medium text-emerald-50/90 mt-0.5">
              Comece aqui · Guia simples tela por tela (Xbox Series S|X)
            </span>
          </a>

          <a
            href={XBOX360_URLS.xeniaUwp}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="cta-xenia-download"
            className="flex flex-col items-center justify-center w-full rounded-2xl border border-emerald-400/45 bg-emerald-500/12 hover:bg-emerald-500/20 text-white py-3.5 px-6 transition-all no-underline text-center"
          >
            <span className="inline-flex items-center gap-2 font-bold text-sm sm:text-base text-emerald-100">
              <Download className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>Baixar Aplicativo Xenia (com Catálogo na TV)</span>
            </span>
            <span className="text-xs text-slate-300 mt-0.5">
              Não abra no celular/PC — envie para o Xbox seguindo o guia acima
            </span>
          </a>
        </div>

        {/* Notas curtas e uteis sem bloco gigante */}
        <div className="pt-3 border-t border-white/10 space-y-2 text-center text-xs text-slate-300">
          <p>
            Seu console é <strong>Xbox One</strong>?{' '}
            <a
              href={XBOX360_URLS.xboxOneGuide}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-emerald-300 hover:text-emerald-200 underline"
            >
              Abrir guia para Xbox One →
            </a>
          </p>
          <p className="text-slate-400">
            Já tem o Xenia e veio atualizar? Baixe acima e envie <strong>por cima</strong> (nunca
            desinstale).
          </p>
        </div>
      </div>

      <SupportStrip />
    </section>
  );
}

/* ── Modo Rapido: Downloads Diretos (para quem ja conhece o sistema) ── */
function DirectDownloadsStep({ catalogs, onBack }) {
  return (
    <section
      data-testid="direct-downloads-view"
      aria-label="Downloads diretos e atalhos rápidos"
      className="space-y-5 animate-fade-in"
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button
          type="button"
          data-testid="btn-back-to-chooser"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 text-emerald-400" />
          <span>Voltar para início guiado</span>
        </button>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-300">
          <Zap className="h-3.5 w-3.5" />
          <span>Downloads Diretos</span>
        </span>
      </div>

      <div className="rounded-3xl border border-slate-700/80 bg-[#172133] p-5 sm:p-7 shadow-xl space-y-5">
        <h2 className="text-xl font-extrabold text-white">Acesso Rápido aos Arquivos</h2>

        <div className="divide-y divide-slate-800">
          {/* PC */}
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

          {/* Xbox 360 */}
          <div className="py-3.5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Gamepad2 className="h-5 w-5 text-emerald-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">Console Xbox 360</p>
                  <p className="text-xs text-slate-400">Xbox Companion (PC), ZIPs de celular e guia em vídeo</p>
                </div>
              </div>
              <a
                href={XBOX360_URLS.xbox360Companion}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 no-underline shrink-0 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Xbox Companion (.exe)</span>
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

          {/* Xbox One / Series */}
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

          {/* Catalogos Online */}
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

          {/* Acesso Legado Drive */}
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

      <SupportStrip />
    </section>
  );
}

export function Xbox360Access() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [authStatus, setAuthStatus] = useState('loading');
  const [userSystems, setUserSystems] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [boxImgSrc, setBoxImgSrc] = useState(XBOX360_URLS.productBoxImage);

  // Tela ativa: 'choose' (Tela 1 super limpa), 'pc' | 'xbox360' | 'xboxone_series' (Tela 2 focada), ou 'direct'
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

  const hasRghCatalog = useMemo(
    () => entitledCatalogs.some((c) => c.id === 'xbox360rgh'),
    [entitledCatalogs],
  );

  // Qual link de catalogo abrir quando o cliente quer "Ver lista de jogos" direto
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

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto pb-8">
        {/* Retorno discreto para Meus Produtos */}
        <div className="mb-5">
          <Link
            to="/area-cliente"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white no-underline transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Meus Produtos</span>
          </Link>
        </div>

        {/* Estado: Carregando */}
        {authStatus === 'loading' && (
          <div
            data-testid="xbox360-loading"
            className="flex flex-col items-center justify-center py-20 text-center space-y-3"
          >
            <RefreshCw className="h-8 w-8 text-emerald-400 animate-spin" />
            <h1 className="text-lg font-bold text-white">Liberando seus jogos...</h1>
          </div>
        )}

        {/* Estado: Erro na consulta de direitos */}
        {authStatus === 'error' && (
          <div
            data-testid="xbox360-error"
            className="my-8 rounded-2xl border border-red-500/35 bg-red-950/35 p-6 sm:p-8 text-center space-y-4"
          >
            <AlertCircle className="h-10 w-10 text-red-400 mx-auto" />
            <div className="space-y-1">
              <h1 className="text-lg font-bold text-white">Não conseguimos carregar seu acesso</h1>
              <p className="text-sm text-slate-300">{errorMsg}</p>
            </div>
            <div className="flex items-center justify-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => checkEntitlement({ current: true })}
                className="inline-flex items-center gap-2 rounded-xl bg-red-500 hover:bg-red-400 text-slate-950 font-bold text-sm px-5 py-2.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Tentar novamente</span>
              </button>
              <Link
                to="/area-cliente"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-900/70 hover:bg-slate-800 text-slate-200 font-semibold text-sm px-4 py-2.5 no-underline transition-colors"
              >
                <span>Voltar</span>
              </Link>
            </div>
          </div>
        )}

        {/* Estado: Acesso Restrito */}
        {authStatus === 'denied' && (
          <div
            data-testid="xbox360-denied"
            className="my-8 rounded-2xl border border-amber-500/35 bg-[#1e293b]/95 p-6 sm:p-8 text-center space-y-4 shadow-xl"
          >
            <ShieldAlert className="h-11 w-11 text-amber-400 mx-auto" />
            <div className="space-y-1.5">
              <h1 className="text-xl font-extrabold text-white">Acesso Restrito</h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                O pacote <strong>Plataforma Xbox 360</strong> ainda não está liberado nesta conta
                {user?.email ? ` (${user.email})` : ''}. Confira se entrou com o e-mail da compra.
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
            {/* TELA 1: Vitrine limpa de produto entregue + 1 unica pergunta */}
            {activeView === 'choose' && (
              <div data-testid="device-chooser-view" className="space-y-6 animate-fade-in">
                {/* Cabecalho de entrega do produto (visual imediato dos jogos) */}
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
                        Seus +3.000 Jogos de Xbox 360
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-300">
                        Acesso vitalício ativo · Inclui bônus Xbox Clássico
                      </p>
                    </div>
                  </div>
                </header>

                {/* Pergunta unica + 3 botoes gigantes */}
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

                {/* Barra discreta para recorrentes, lista de jogos e Drive legado */}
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

            {/* TELA 2: Entrega focada exclusivamente no aparelho escolhido */}
            {activeView === 'pc' && (
              <PcDeliveryStep userEmail={user?.email} onBack={() => openView('choose')} />
            )}

            {activeView === 'xbox360' && (
              <Xbox360DeliveryStep
                hasRghCatalog={hasRghCatalog}
                onBack={() => openView('choose')}
              />
            )}

            {activeView === 'xboxone_series' && (
              <XboxOneSeriesDeliveryStep onBack={() => openView('choose')} />
            )}

            {/* TELA 3: Downloads Diretos para usuario recorrente */}
            {activeView === 'direct' && (
              <DirectDownloadsStep
                catalogs={entitledCatalogs}
                onBack={() => openView('choose')}
              />
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}

export default Xbox360Access;
