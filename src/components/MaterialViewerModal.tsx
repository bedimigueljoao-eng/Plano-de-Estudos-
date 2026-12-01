import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, FileText, X } from 'lucide-react';
import { loadPdfBlob } from '../lib/db';
import { formatFileSize } from '../lib/format';
import { getYouTubeEmbedUrl, getYouTubeWatchUrl } from '../lib/youtube';
import { Material } from '../types/study';

interface MaterialViewerModalProps {
  material: Material | null;
  onClose: () => void;
}

export const MaterialViewerModal: React.FC<MaterialViewerModalProps> = ({ material, onClose }) => {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    let activeUrl: string | null = null;
    setPdfUrl(null);
    setPdfError(null);

    if (!material || material.type !== 'pdf' || !material.pdfBlobId) {
      return;
    }

    setPdfLoading(true);
    loadPdfBlob(material.pdfBlobId)
      .then((blob) => {
        if (!blob) {
          setPdfError('Arquivo PDF não encontrado no armazenamento local.');
          return;
        }
        activeUrl = URL.createObjectURL(blob);
        setPdfUrl(activeUrl);
      })
      .catch(() => {
        setPdfError('Não foi possível carregar este PDF.');
      })
      .finally(() => {
        setPdfLoading(false);
      });

    return () => {
      if (activeUrl) {
        URL.revokeObjectURL(activeUrl);
      }
    };
  }, [material]);

  if (!material) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={material.title}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-6"
    >
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-3 shrink-0" />

        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              {material.title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {material.type === 'pdf' &&
                `Documento PDF · ${material.pdfFileName ?? 'arquivo.pdf'} · ${formatFileSize(material.pdfFileSize)}`}
              {material.type === 'youtube' && 'Vídeo do YouTube'}
              {material.type === 'nota' && 'Nota de apoio'}
              {material.type === 'link' && 'Link de referência'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {material.type === 'pdf' && pdfUrl && (
              <a
                href={pdfUrl}
                download={material.pdfFileName || `${material.title}.pdf`}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Download className="w-4 h-4" />
                <span>Baixar PDF</span>
              </a>
            )}
            {material.type === 'youtube' && material.youtubeId && (
              <a
                href={getYouTubeWatchUrl(material.youtubeId)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Abrir no YouTube</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar visualizador"
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-slate-50 dark:bg-slate-950">
          {material.type === 'pdf' && (
            <div className="space-y-3">
              {pdfLoading && (
                <div className="h-[60vh] flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                  Carregando documento PDF...
                </div>
              )}
              {pdfError && (
                <div className="p-6 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 text-sm text-rose-700 dark:text-rose-300">
                  {pdfError}
                </div>
              )}
              {pdfUrl && !pdfLoading && (
                <>
                  <div className="hidden sm:block rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 h-[68vh]">
                    <iframe
                      src={pdfUrl}
                      title={material.title}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="sm:hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-center space-y-4">
                    <FileText className="w-10 h-10 mx-auto text-blue-600 dark:text-blue-400" />
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {material.pdfFileName || material.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Em celulares e APKs Android, abra o PDF no leitor nativo ou baixe para visualizar em tela cheia.
                      </p>
                    </div>
                    <div className="flex flex-col gap-2">
                      <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 min-h-[44px] w-full rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Abrir PDF no Leitor</span>
                      </a>
                      <a
                        href={pdfUrl}
                        download={material.pdfFileName || `${material.title}.pdf`}
                        className="inline-flex items-center justify-center gap-2 min-h-[44px] w-full rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium"
                      >
                        <Download className="w-4 h-4" />
                        <span>Baixar Arquivo</span>
                      </a>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {material.type === 'youtube' && material.youtubeId && (
            <div className="space-y-4">
              <div className="aspect-video w-full rounded-xl overflow-hidden bg-black border border-slate-200 dark:border-slate-800">
                <iframe
                  src={getYouTubeEmbedUrl(material.youtubeId)}
                  title={material.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full"
                />
              </div>
              {material.content && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                  {material.content}
                </div>
              )}
            </div>
          )}

          {material.type === 'nota' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
              {material.content || 'Sem conteúdo registrado.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
