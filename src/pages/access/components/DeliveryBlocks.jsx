import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  HelpCircle,
  Laptop,
  MessageCircle,
  PlayCircle,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';

export function SupportStrip({ whatsappSupport }) {
  return (
    <div className="pt-2 flex items-center justify-center">
      <a
        href={whatsappSupport}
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

export function CopyPageLinkForPcBox({ title, description, fallbackUrl }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const urlToCopy =
      typeof window !== 'undefined' && window.location?.href?.startsWith('http')
        ? window.location.href
        : fallbackUrl;
    try {
      navigator.clipboard?.writeText(urlToCopy);
    } catch {
      // fallback silencioso
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div
      data-testid="mobile-open-on-pc-notice"
      className="rounded-2xl border border-amber-400/50 bg-amber-500/12 p-4 sm:p-5 space-y-3 text-center"
    >
      <div className="space-y-1">
        <p className="text-sm font-extrabold text-amber-200">{title}</p>
        <p className="text-xs sm:text-sm text-amber-100/90 leading-relaxed">{description}</p>
      </div>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center justify-center gap-2 w-full sm:w-auto rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm px-5 py-3 transition-colors cursor-pointer"
      >
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        <span>{copied ? 'Link copiado! Abra no seu PC' : 'Copiar link para abrir no computador'}</span>
      </button>
    </div>
  );
}

export function PcVideoCard({ video, isPlaying, onPlay }) {
  return (
    <article
      data-testid={`video-card-${video.id}`}
      className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 ${
        video.isPrimary
          ? 'border-emerald-400/35 bg-gradient-to-b from-emerald-500/10 to-slate-950/55'
          : 'border-slate-700/80 bg-slate-950/55'
      }`}
    >
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span
            className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide ${
              video.isPrimary
                ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300'
                : 'border-sky-400/35 bg-sky-500/15 text-sky-300'
            }`}
          >
            {video.pill}
          </span>
          <span className="rounded-full bg-blue-500/20 px-2.5 py-0.5 text-xs font-bold text-blue-300">
            {video.duration}
          </span>
        </div>
        <h3 className="text-base sm:text-lg font-extrabold text-white leading-snug">
          {video.title}
        </h3>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{video.description}</p>
      </div>

      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-slate-700/90 bg-black">
        {isPlaying ? (
          <video
            data-testid={`video-player-${video.id}`}
            src={video.src}
            poster={video.poster}
            controls
            autoPlay
            playsInline
            preload="metadata"
            className="h-full w-full block bg-black"
          />
        ) : (
          <button
            type="button"
            data-testid={`video-poster-${video.id}`}
            onClick={() => onPlay(video.id)}
            aria-label={video.ariaLabel}
            className="group relative block h-full w-full cursor-pointer border-0 bg-black p-0 text-left"
          >
            <img
              src={video.poster}
              alt={video.alt}
              loading={video.isPrimary ? 'eager' : 'lazy'}
              className="h-full w-full object-cover opacity-85 transition-opacity group-hover:opacity-100"
            />
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-gradient-to-b from-black/15 to-black/60">
              <span className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-[#16a34a] text-white shadow-xl transition-transform group-hover:scale-105 group-hover:bg-[#15803d]">
                <PlayCircle className="h-8 w-8" />
              </span>
              <span className="rounded-full border border-white/20 bg-slate-950/90 px-3.5 py-1 text-xs font-bold text-white">
                Tocar vídeo ({video.duration})
              </span>
            </span>
          </button>
        )}
      </div>
    </article>
  );
}

export function PcDeliveryPanel({
  userEmail,
  isMobile,
  installerUrl,
  pagePublicUrl,
  whatsappSupport,
  stepThreeText = 'Escolha o jogo que quiser na lista e clique para jogar!',
  videos = [],
  extraContent = null,
}) {
  const [copied, setCopied] = useState(false);
  const [showWindowsTip, setShowWindowsTip] = useState(false);
  const [playingVideoId, setPlayingVideoId] = useState(null);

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
      <div className="rounded-3xl border border-emerald-400/40 bg-gradient-to-b from-[#13291e] via-[#172133] to-[#131c2e] p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
            <Laptop className="h-7 w-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Jogar no PC ou Notebook
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto">
            Baixe o aplicativo no seu computador Windows. Os <strong>jogos</strong> já estão
            dentro dele — é só escolher e jogar.
          </p>
        </div>

        {isMobile ? (
          <div className="space-y-3">
            <CopyPageLinkForPcBox
              title="Você está acessando pelo celular"
              description="Este aplicativo funciona apenas no computador ou notebook com Windows (não abre no celular). Copie o link abaixo, abra no seu computador e clique em baixar lá."
              fallbackUrl={pagePublicUrl}
            />
            <div className="text-center">
              <a
                href={installerUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="cta-pc-download"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-slate-200 underline"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Baixar mesmo assim (arquivo .exe para Windows)</span>
              </a>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <a
              href={installerUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="cta-pc-download"
              className="flex items-center justify-center gap-3 w-full rounded-2xl bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:from-[#15803d] hover:to-[#16a34a] active:scale-[0.99] text-white font-extrabold text-base sm:text-lg py-4 px-6 shadow-[0_8px_28px_rgba(34,197,94,0.35)] transition-all no-underline"
            >
              <Download className="h-5 w-5 shrink-0" />
              <span>BAIXAR APLICATIVO DOS JOGOS</span>
            </a>
            <p className="text-center text-xs text-slate-400">
              Para computador Windows · Funciona com controle ou teclado
            </p>
          </div>
        )}

        <ol className="space-y-3 pt-2 border-t border-white/10">
          <li className="flex items-center gap-3.5 rounded-xl bg-slate-950/45 px-4 py-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 text-xs font-extrabold">
              1
            </span>
            <span className="text-sm text-slate-100">
              Baixe e abra o arquivo no seu <strong>computador Windows</strong>.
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
            <span className="text-sm text-slate-100">{stepThreeText}</span>
          </li>
        </ol>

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

        {videos.length > 0 && (
          <div className="pt-4 border-t border-white/10 space-y-4" data-testid="pc-tutorial-videos">
            <div className="text-center space-y-1">
              <h3 className="text-lg sm:text-xl font-extrabold text-white">
                Vídeos passo a passo no PC
              </h3>
              <p className="text-xs sm:text-sm text-slate-300">
                Veja na prática como instalar, buscar jogos, baixar capas e configurar controle ou teclado.
              </p>
            </div>
            <div className="space-y-4">
              {videos.map((video) => (
                <PcVideoCard
                  key={video.id}
                  video={video}
                  isPlaying={playingVideoId === video.id}
                  onPlay={setPlayingVideoId}
                />
              ))}
            </div>
          </div>
        )}

        {extraContent}
      </div>

      <SupportStrip whatsappSupport={whatsappSupport} />
    </section>
  );
}

export function GuideWarningModal({ pendingAction, guideUrl, onOpenGuide, onProceed, onCancel }) {
  if (!pendingAction) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-warning-title"
      data-testid="guide-warning-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in"
    >
      <div className="w-full max-w-md rounded-3xl border border-amber-400/50 bg-[#172133] p-6 shadow-2xl space-y-5">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-300">
            <AlertTriangle className="h-6 w-6" />
          </span>
          <div className="space-y-1">
            <h3 id="guide-warning-title" className="text-lg font-extrabold text-white">
              Recomendamos ver o guia primeiro
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Você ainda não abriu o guia passo a passo. Ele mostra exatamente o que funciona
              no seu aparelho e evita baixar o arquivo errado.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-700/80 bg-slate-950/60 px-3.5 py-2.5 text-xs text-slate-200">
          Item selecionado: <strong>{pendingAction.label}</strong>
        </div>

        <p className="text-xs sm:text-sm font-semibold text-amber-100">
          {pendingAction.type === 'download'
            ? 'Deseja mesmo baixar este arquivo sem antes ter visto o guia?'
            : 'Deseja mesmo abrir esta área sem antes ter visto o guia?'}
        </p>

        <div className="space-y-2.5">
          <a
            href={guideUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="guide-warning-open-guide"
            onClick={onOpenGuide}
            className="flex items-center justify-center gap-2 w-full rounded-xl bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:from-[#15803d] hover:to-[#16a34a] text-white font-extrabold text-sm py-3 px-4 no-underline transition-all"
          >
            <PlayCircle className="h-4 w-4 shrink-0" />
            <span>Ver o guia primeiro (Recomendado)</span>
          </a>

          {pendingAction.type === 'download' ? (
            <a
              href={pendingAction.href}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="guide-warning-confirm-proceed"
              onClick={onProceed}
              className="flex items-center justify-center gap-2 w-full rounded-xl border border-slate-600 bg-slate-900 hover:bg-slate-800 text-slate-200 font-bold text-xs sm:text-sm py-2.5 px-4 no-underline transition-colors"
            >
              <span>Sim, baixar mesmo assim</span>
            </a>
          ) : (
            <Link
              to={pendingAction.to}
              data-testid="guide-warning-confirm-proceed"
              onClick={onProceed}
              className="flex items-center justify-center gap-2 w-full rounded-xl border border-slate-600 bg-slate-900 hover:bg-slate-800 text-slate-200 font-bold text-xs sm:text-sm py-2.5 px-4 no-underline transition-colors"
            >
              <span>Sim, abrir mesmo assim</span>
            </Link>
          )}

          <button
            type="button"
            data-testid="guide-warning-cancel"
            onClick={onCancel}
            className="w-full text-center text-xs font-semibold text-slate-400 hover:text-slate-200 py-1.5 cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}

export function AccessStatusState({ authStatus, testIdPrefix, packageLabel, userEmail, errorMsg, onRetry }) {
  if (authStatus === 'loading') {
    return (
      <div
        data-testid={`${testIdPrefix}-loading`}
        className="flex flex-col items-center justify-center py-20 text-center space-y-3"
      >
        <RefreshCw className="h-8 w-8 text-emerald-400 animate-spin" />
        <h1 className="text-lg font-bold text-white">Liberando seus jogos...</h1>
      </div>
    );
  }

  if (authStatus === 'error') {
    return (
      <div
        data-testid={`${testIdPrefix}-error`}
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
            onClick={onRetry}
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
    );
  }

  if (authStatus === 'denied') {
    return (
      <div
        data-testid={`${testIdPrefix}-denied`}
        className="my-8 rounded-2xl border border-amber-500/35 bg-[#1e293b]/95 p-6 sm:p-8 text-center space-y-4 shadow-xl"
      >
        <ShieldAlert className="h-11 w-11 text-amber-400 mx-auto" />
        <div className="space-y-1.5">
          <h1 className="text-xl font-extrabold text-white">Acesso Restrito</h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            O pacote <strong>{packageLabel}</strong> ainda não está liberado nesta conta
            {userEmail ? ` (${userEmail})` : ''}. Confira se entrou com o e-mail da compra.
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
    );
  }

  return null;
}
