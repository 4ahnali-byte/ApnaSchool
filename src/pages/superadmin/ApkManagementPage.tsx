import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileArchive,
  Link2,
  LoaderCircle,
  QrCode,
  Share2,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  deleteApkRelease,
  formatFileSize,
  formatReleaseDate,
  getApkDownloadApiUrl,
  getApkDownloadPageUrl,
  getOfficialAppOrigin,
  setApkReleasePublished,
  subscribeToApkReleases,
  subscribeToCurrentApkRelease,
  uploadApkRelease,
  type ApkRelease,
} from '../../lib/apkDistribution';
import { formatFirestoreErrorMessage } from '../../lib/firebase';
import { ApnaSchoolLogo } from '../../components/ApnaSchoolLogo';
import { BUTTON_VARIANTS, CONTROLS, SURFACES, TYPE } from '../../theme/designTokens';

interface ApkManagementPageProps {
  isMobileView?: boolean;
}

function isHttpsPublicOrigin(): boolean {
  try {
    getOfficialAppOrigin();
    return true;
  } catch {
    return false;
  }
}

export const ApkManagementPage: React.FC<ApkManagementPageProps> = ({ isMobileView = false }) => {
  const [releases, setReleases] = useState<ApkRelease[]>([]);
  const [currentReleaseId, setCurrentReleaseId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [versionName, setVersionName] = useState('');
  const [versionCode, setVersionCode] = useState('');
  const [releaseNotes, setReleaseNotes] = useState('');
  const [apkFile, setApkFile] = useState<File | null>(null);
  const [qrReleaseId, setQrReleaseId] = useState<string | null>(null);
  const [qrImage, setQrImage] = useState('');
  const [qrLink, setQrLink] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    const handleError = (reason: Error) => {
      if (!active) return;
      setLoading(false);
      setError(formatFirestoreErrorMessage(reason));
    };
    const stopReleases = subscribeToApkReleases(
      (items) => {
        if (!active) return;
        setReleases(items);
        setLoading(false);
      },
      handleError
    );
    const stopCurrent = subscribeToCurrentApkRelease(setCurrentReleaseId, handleError);
    return () => {
      active = false;
      stopReleases();
      stopCurrent();
    };
  }, []);

  const currentRelease = releases.find((release) => release.id === currentReleaseId) || null;
  const qrRelease = releases.find((release) => release.id === qrReleaseId) || null;
  const totalDownloads = useMemo(
    () => releases.reduce((total, release) => total + release.downloadCount, 0),
    [releases]
  );
  const canShare = isHttpsPublicOrigin();

  const handleUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!apkFile) {
      setError('Choose an APK file to upload.');
      return;
    }
    setBusy(true);
    setProgress(0);
    setError('');
    setNotice('');
    try {
      await uploadApkRelease(
        apkFile,
        versionName.trim(),
        Number(versionCode),
        releaseNotes.trim(),
        setProgress
      );
      setVersionName('');
      setVersionCode('');
      setReleaseNotes('');
      setApkFile(null);
      const input = document.getElementById('apk-file-input');
      if (input instanceof HTMLInputElement) input.value = '';
      setNotice('APK uploaded and verified. Review the release in history, then publish it when ready.');
    } catch (reason) {
      setError(formatFirestoreErrorMessage(reason));
    } finally {
      setBusy(false);
      setProgress(0);
    }
  };

  const handlePublication = async (release: ApkRelease, publish: boolean) => {
    const question = publish
      ? `Publish ApnaSchool ${release.versionName}? This makes it the current release shown on the public download page.`
      : `Unpublish ApnaSchool ${release.versionName}? If it is the current release, the most recently published remaining version will become current.`;
    if (!window.confirm(question)) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await setApkReleasePublished(release.id, publish);
      setNotice(publish ? `Version ${release.versionName} is now published.` : `Version ${release.versionName} was unpublished.`);
    } catch (reason) {
      setError(formatFirestoreErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (release: ApkRelease) => {
    if (!window.confirm(`Permanently remove ApnaSchool ${release.versionName} and its APK file? This cannot be undone.`)) {
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await deleteApkRelease(release.id);
      setNotice(`Version ${release.versionName} and its APK file were removed.`);
    } catch (reason) {
      setError(formatFirestoreErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateQr = async (release: ApkRelease) => {
    setError('');
    setNotice('');
    try {
      const QRCode = await import('qrcode');
      const link = getApkDownloadPageUrl(release.id);
      const image = await QRCode.toDataURL(link, {
        errorCorrectionLevel: 'H',
        margin: 2,
        width: 320,
        color: { dark: '#0F2A44', light: '#FFFFFF' },
      });
      setQrReleaseId(release.id);
      setQrLink(link);
      setQrImage(image);
    } catch (reason) {
      setError(formatFirestoreErrorMessage(reason));
    }
  };

  const handleCopyLink = async () => {
    if (!qrLink) return;
    try {
      await navigator.clipboard.writeText(qrLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch (reason) {
      setError(`Could not copy the download link: ${formatFirestoreErrorMessage(reason)}`);
    }
  };

  const handleShare = async () => {
    if (!qrLink) return;
    const shareData = { title: 'ApnaSchool Android app', text: 'Download the official ApnaSchool Android app.', url: qrLink };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await handleCopyLink();
      }
    } catch (reason) {
      if (reason instanceof Error && reason.name === 'AbortError') return;
      setError(`Could not share the download link: ${formatFirestoreErrorMessage(reason)}`);
    }
  };

  return (
    <div className={isMobileView ? 'space-y-4' : 'space-y-6'}>
      <div className="flex flex-col gap-1">
        <h2 className={TYPE.pageTitle}>ApnaSchool app distribution</h2>
        <p className={TYPE.body}>
          Upload verified Android releases, publish the current version, and share its official download page.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm text-[#166534]">
          {notice}
        </div>
      )}

      <div className={`grid gap-4 ${isMobileView ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-3'}`}>
        <section className={`${SURFACES.card} p-5 sm:p-6 xl:col-span-2`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#2563EB]">Current release</p>
              <h3 className="mt-1 text-xl font-semibold text-[#0F2A44]">
                {currentRelease ? `ApnaSchool ${currentRelease.versionName}` : 'No APK published'}
              </h3>
              <p className="mt-1 text-sm text-[#64748B]">
                {currentRelease
                  ? `Version code ${currentRelease.versionCode} · ${formatFileSize(currentRelease.sizeBytes)}`
                  : 'Upload an APK release to make the official download page available.'}
              </p>
            </div>
            <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB] sm:flex">
              <Smartphone className="h-6 w-6" aria-hidden="true" />
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className={`${SURFACES.subCard} p-3`}>
              <div className="text-xs text-[#64748B]">Total downloads</div>
              <div className="mt-1 text-xl font-semibold tabular-nums text-[#0F2A44]">{totalDownloads.toLocaleString()}</div>
            </div>
            <div className={`${SURFACES.subCard} p-3`}>
              <div className="text-xs text-[#64748B]">Release history</div>
              <div className="mt-1 text-xl font-semibold tabular-nums text-[#0F2A44]">{releases.length}</div>
            </div>
          </div>

          {currentRelease && (
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!canShare}
                onClick={() => void handleGenerateQr(currentRelease)}
                className={BUTTON_VARIANTS.primary}
                title={!canShare ? 'Configure an HTTPS public app origin to share releases.' : undefined}
              >
                <QrCode className="h-4 w-4" aria-hidden="true" />
                <span>Generate QR code</span>
              </button>
              <a
                className={BUTTON_VARIANTS.outline}
                href={getApkDownloadApiUrl(currentRelease.id)}
                target="_blank"
                rel="noreferrer"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download APK</span>
              </a>
            </div>
          )}

          {qrImage && qrRelease && qrRelease.status === 'published' && (
            <div className="mt-5 grid gap-5 rounded-xl border border-[#D8E6FA] bg-[#F6FAFF] p-4 sm:grid-cols-[180px_1fr] sm:items-center">
              <div className="flex justify-center rounded-lg bg-white p-2">
                <img className="h-40 w-40" src={qrImage} alt={`QR code for ApnaSchool ${qrRelease.versionName} download page`} />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-[#0F2A44]">Scan to open the official {qrRelease.versionName} download page</h4>
                <p className="mt-1 break-all font-mono text-xs text-[#475569]">{qrLink}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => void handleCopyLink()} className={BUTTON_VARIANTS.outlineCompact}>
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    <span>{copied ? 'Copied' : 'Copy link'}</span>
                  </button>
                  <button type="button" onClick={() => void handleShare()} className={BUTTON_VARIANTS.outlineCompact}>
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    <span>Share link</span>
                  </button>
                  <a
                    className={BUTTON_VARIANTS.outlineCompact}
                    href={qrImage}
                    download={`apnaschool-${qrRelease.versionName}-qr.png`}
                  >
                    <ArrowDownToLine className="h-4 w-4" aria-hidden="true" />
                    <span>Download PNG</span>
                  </a>
                  <a className={`${BUTTON_VARIANTS.ghost} min-h-9`} href={qrLink} target="_blank" rel="noreferrer">
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    <span>Preview page</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </section>

        <section className={`${SURFACES.card} p-5 sm:p-6`}>
          <div className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
            <h3 className={TYPE.sectionTitle}>Upload APK release</h3>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
            APK archive, up to 500 MB. The server verifies the archive, file metadata, and SHA-256 checksum.
          </p>
          <form className="mt-5 space-y-4" onSubmit={(event) => void handleUpload(event)}>
            <div>
              <label className={TYPE.label} htmlFor="apk-version-name">Version name</label>
              <input
                id="apk-version-name"
                className={CONTROLS.input}
                value={versionName}
                onChange={(event) => setVersionName(event.target.value)}
                placeholder="e.g. 1.4.0"
                maxLength={32}
                required
              />
            </div>
            <div>
              <label className={TYPE.label} htmlFor="apk-version-code">Version code</label>
              <input
                id="apk-version-code"
                className={CONTROLS.input}
                type="number"
                min="1"
                max="2147483647"
                step="1"
                value={versionCode}
                onChange={(event) => setVersionCode(event.target.value)}
                placeholder="e.g. 10400"
                required
              />
            </div>
            <div>
              <label className={TYPE.label} htmlFor="apk-release-notes">Release notes</label>
              <textarea
                id="apk-release-notes"
                className={CONTROLS.textarea}
                rows={3}
                maxLength={2000}
                value={releaseNotes}
                onChange={(event) => setReleaseNotes(event.target.value)}
                placeholder="What changed in this version?"
              />
            </div>
            <div>
              <label className={TYPE.label} htmlFor="apk-file-input">APK file</label>
              <input
                id="apk-file-input"
                className={`${CONTROLS.input} file:mr-3 file:rounded-md file:border-0 file:bg-[#EFF6FF] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#1D4ED8]`}
                type="file"
                accept=".apk,application/vnd.android.package-archive"
                onChange={(event) => setApkFile(event.target.files?.[0] || null)}
                required
              />
              {apkFile && (
                <p className="mt-1.5 truncate text-xs text-[#64748B]">
                  {apkFile.name} · {formatFileSize(apkFile.size)}
                </p>
              )}
            </div>
            {busy && progress > 0 && (
              <div aria-live="polite">
                <div className="mb-1 flex justify-between text-xs text-[#475569]">
                  <span>{progress < 100 ? 'Uploading APK' : 'Verifying APK on the server'}</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#EFF3F8]">
                  <div className="h-full rounded-full bg-[#2563EB] transition-[width]" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}
            <button type="submit" className={`${BUTTON_VARIANTS.primary} w-full`} disabled={busy}>
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <FileArchive className="h-4 w-4" aria-hidden="true" />}
              <span>{busy ? (progress < 100 ? 'Uploading…' : 'Verifying…') : 'Upload and verify APK'}</span>
            </button>
          </form>
        </section>
      </div>

      <section className={`${SURFACES.card} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0F2A44]/[0.08] px-5 py-4 sm:px-6">
          <div>
            <h3 className={TYPE.sectionTitle}>Release history</h3>
            <p className="mt-1 text-xs text-[#64748B]">Previous APKs stay available until a Super Admin explicitly removes them.</p>
          </div>
          <ShieldCheck className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
        </div>
        {loading ? (
          <div className="flex items-center gap-2 px-5 py-8 text-sm text-[#64748B] sm:px-6">
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading releases
          </div>
        ) : releases.length === 0 ? (
          <div className="px-5 py-10 text-center sm:px-6">
            <FileArchive className="mx-auto h-8 w-8 text-[#94A3B8]" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-[#0F2A44]">No APK versions uploaded</p>
            <p className="mt-1 text-xs text-[#64748B]">A real APK file is required before a download page can be published.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#0F2A44]/[0.08]">
            {releases.map((release) => {
              const isCurrent = currentReleaseId === release.id;
              return (
                <article key={release.id} className="flex flex-col gap-4 px-5 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <h4 className="text-sm font-semibold text-[#0F2A44]">ApnaSchool {release.versionName}</h4>
                      <span className="rounded-md bg-[#EFF6FF] px-2 py-0.5 text-xs font-medium text-[#1D4ED8]">
                        {release.status === 'draft' ? 'Draft' : release.status === 'unpublished' ? 'Unpublished' : isCurrent ? 'Current' : 'Published'}
                      </span>
                      <span className="font-mono text-xs text-[#64748B]">code {release.versionCode}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#64748B]">
                      {formatFileSize(release.sizeBytes)} · Uploaded {formatReleaseDate(release.uploadedAt)} ·{' '}
                      {release.downloadCount.toLocaleString()} downloads
                      {release.publishedAt ? ` · Published ${formatReleaseDate(release.publishedAt)}` : ''}
                    </p>
                    {release.releaseNotes && (
                      <p className="mt-2 whitespace-pre-wrap text-sm text-[#475569]">{release.releaseNotes}</p>
                    )}
                    <p className="mt-2 break-all font-mono text-[11px] text-[#64748B]">SHA-256 · {release.sha256}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 lg:justify-end">
                    {release.status === 'published' && (
                      <button
                        type="button"
                        disabled={busy || !canShare}
                        onClick={() => void handleGenerateQr(release)}
                        className={BUTTON_VARIANTS.outlineCompact}
                        title={!canShare ? 'Configure an HTTPS public app origin to share releases.' : undefined}
                      >
                        <QrCode className="h-4 w-4" aria-hidden="true" />
                        <span>QR code</span>
                      </button>
                    )}
                    {release.status === 'published' ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handlePublication(release, false)}
                        className={BUTTON_VARIANTS.outlineCompact}
                      >
                        <Link2 className="h-4 w-4" aria-hidden="true" />
                        <span>Unpublish</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handlePublication(release, true)}
                        className={BUTTON_VARIANTS.primaryCompact}
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>Publish</span>
                      </button>
                    )}
                    {!isCurrent && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDelete(release)}
                        className={BUTTON_VARIANTS.dangerOutline}
                        aria-label={`Remove ApnaSchool ${release.versionName}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
