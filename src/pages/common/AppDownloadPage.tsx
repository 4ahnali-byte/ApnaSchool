import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Fingerprint,
  MessageCircle,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { ApnaSchoolLogo } from '../../components/ApnaSchoolLogo';
import { PressButton } from '../../components/MotionPrimitives';
import { copyTextReliably, usePWAInstall } from '../../hooks/usePWAInstall';
import { BUTTON_VARIANTS, ICON_STROKE_WIDTH, SURFACES } from '../../theme/designTokens';

interface AppDownloadPageProps {
  onBack: () => void;
  backLabel?: string;
}

function getPublicShareDownloadUrl(): string {
  if (typeof window === 'undefined') return '/?page=download';
  const origin = window.location.origin.replace('://ais-dev-', '://ais-pre-');
  return `${origin}/?page=download`;
}

function getPublicAppRootUrl(): string {
  if (typeof window === 'undefined') return '/';
  return window.location.origin.replace('://ais-dev-', '://ais-pre-');
}

export const AppDownloadPage: React.FC<AppDownloadPageProps> = ({
  onBack,
  backLabel = 'Back to Login',
}) => {
  const { isInstallable, isInstalled, isIOS, isEmbedded, install } = usePWAInstall();
  const [copiedLink, setCopiedLink] = useState(false);
  const [installNotice, setInstallNotice] = useState('');

  const shareUrl = getPublicShareDownloadUrl();
  const appRootUrl = getPublicAppRootUrl();
  const shareMessage = `ApnaSchool Mobile App (Built by Ranjha Farhan) download & install karein: ${shareUrl}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

  const handleCopyLink = async () => {
    await copyTextReliably(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'ApnaSchool — Mobile App Download',
          text: 'ApnaSchool Mobile App — Built by Ranjha Farhan',
          url: shareUrl,
        });
        return;
      } catch {
        // fallback to clipboard copy
      }
    }
    await handleCopyLink();
  };

  const handleInstallClick = async () => {
    setInstallNotice('');
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        setInstallNotice('ApnaSchool App installed on your device Home Screen.');
      }
      return;
    }
    setInstallNotice(
      isIOS
        ? 'In Safari on iPhone/iPad: tap Share (bottom bar) -> Add to Home Screen.'
        : 'Open this link in Chrome on Android and tap the browser menu (⋮) -> Install App / Add to Home Screen.'
    );
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-[#0F2A44] flex flex-col justify-between p-4 sm:p-6">
      <div className="max-w-xl w-full mx-auto">
        <div className="flex items-center justify-between gap-3 mb-4">
          <button
            type="button"
            onClick={onBack}
            className="min-h-10 px-2.5 -ml-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#0F2A44] rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
            <span>{backLabel}</span>
          </button>

          <span className="text-xs font-semibold text-[#0F2A44] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" strokeWidth={ICON_STROKE_WIDTH} />
            <span>Built by Ranjha Farhan</span>
          </span>
        </div>

        <div className={`${SURFACES.card} p-6 sm:p-8 space-y-6`}>
          <div className="flex flex-col items-center text-center">
            <ApnaSchoolLogo size="lg" variant="circle" layout="vertical" />
            <h1 className="text-2xl font-bold text-[#0F2A44] mt-4 tracking-[-0.015em]">
              Download &amp; Share ApnaSchool
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] mt-1.5 max-w-md leading-relaxed">
              Install ApnaSchool directly on Android or iPhone Home Screen, or share this dedicated link with principals, teachers, students, and parents.
            </p>
            <p className="mt-2 text-xs font-semibold text-[#2563EB]">
              Developed &amp; Built by Ranjha Farhan
            </p>
          </div>

          {/* Direct Install Card */}
          <div className={`${SURFACES.subCard} p-4 sm:p-5 space-y-3`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" strokeWidth={ICON_STROKE_WIDTH} />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#0F2A44]">
                    Mobile App Installation (Android &amp; iOS)
                  </div>
                  <div className="text-xs text-[#64748B]">
                    Runs full-screen with fingerprint lock, offline cache &amp; persistent login
                  </div>
                </div>
              </div>
            </div>

            {isInstalled ? (
              <div className="rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] px-3.5 py-2.5 text-xs font-semibold text-[#15803D] inline-flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE_WIDTH} />
                <span>ApnaSchool App is already installed on this device.</span>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2.5">
                <PressButton
                  type="button"
                  onClick={() => void handleInstallClick()}
                  className={`flex-1 ${BUTTON_VARIANTS.primary}`}
                >
                  <Download className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                  <span>
                    {isInstallable
                      ? 'Install ApnaSchool App'
                      : isIOS
                      ? 'How to Install on iPhone / iPad'
                      : 'Install Mobile App'}
                  </span>
                </PressButton>

                {isEmbedded && (
                  <a
                    href={shareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${BUTTON_VARIANTS.outline} whitespace-nowrap`}
                  >
                    <ExternalLink className="w-4 h-4 text-[#2563EB]" strokeWidth={ICON_STROKE_WIDTH} />
                    <span>Open Direct Link</span>
                  </a>
                )}
              </div>
            )}

            {installNotice && (
              <p className="text-xs font-medium text-[#0F2A44] bg-white border border-[#0F2A44]/10 rounded-lg p-3 leading-relaxed">
                {installNotice}
              </p>
            )}
          </div>

          {/* Dedicated Share Link Box */}
          <div className="space-y-2.5">
            <label htmlFor="share-download-link" className="text-xs font-semibold text-[#0F2A44] block">
              Dedicated App Download &amp; Share Link
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="share-download-link"
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-h-10 rounded-lg border border-slate-300 bg-[#F6F8FB] px-3 text-xs font-mono text-[#0F2A44] select-all"
              />
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className={`${BUTTON_VARIANTS.navyCompact} whitespace-nowrap`}
              >
                {copiedLink ? (
                  <Check className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                ) : (
                  <Copy className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                )}
                <span>{copiedLink ? 'Link Copied!' : 'Copy Share Link'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-11 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 px-4 transition-colors"
              >
                <MessageCircle className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                <span>Share on WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className={BUTTON_VARIANTS.outline}
              >
                <Share2 className="w-4 h-4 text-[#2563EB]" strokeWidth={ICON_STROKE_WIDTH} />
                <span>Share App Link</span>
              </button>
            </div>
          </div>

          {/* APK Packaging Guide (PWABuilder) */}
          <div className="rounded-xl border border-[#0F2A44]/[0.08] bg-[#F6F8FB] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2A44]">
              <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0" strokeWidth={ICON_STROKE_WIDTH} />
              <span>Need a Signed Android .APK File to Send Directly?</span>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              ApnaSchool is configured as a compliant PWA with manifest, offline service worker, and 512px icons. To export a standalone signed Android <span className="font-mono font-semibold text-[#0F2A44]">.apk</span> package, enter the app URL below into <span className="font-semibold text-[#0F2A44]">PWABuilder.com</span> and click <span className="font-semibold text-[#0F2A44]">Package for Store -&gt; Android</span>:
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] font-mono text-[#0F2A44] truncate max-w-full">
                {appRootUrl}
              </span>
              <a
                href={`https://www.pwabuilder.com/?url=${encodeURIComponent(appRootUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
              >
                <span>Open in PWABuilder</span>
                <ExternalLink className="w-3.5 h-3.5" strokeWidth={ICON_STROKE_WIDTH} />
              </a>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4 text-xs text-[#64748B] pt-1">
            <span className="inline-flex items-center gap-1">
              <Fingerprint className="w-3.5 h-3.5 text-[#2563EB]" strokeWidth={ICON_STROKE_WIDTH} />
              <span>Biometric Ready</span>
            </span>
            <span>•</span>
            <span>All 5 Campus Roles</span>
          </div>
        </div>
      </div>

      <footer className="text-center text-xs text-[#64748B] pt-6">
        ApnaSchool Campus Platform • <span className="font-semibold text-[#0F2A44]">Built by Ranjha Farhan</span>
      </footer>
    </div>
  );
};
