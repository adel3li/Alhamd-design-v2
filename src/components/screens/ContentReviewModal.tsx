import React from 'react';
import { X } from 'lucide-react';
import { GlassCard } from '../common/GlassCard';
import { useLang } from '../../i18n';
import { getAllBlessings } from '../../data/loader';

interface ContentReviewModalProps {
  onClose: () => void;
}

export const ContentReviewModal: React.FC<ContentReviewModalProps> = ({ onClose }) => {
  const { t, dir } = useLang();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in" dir={dir}>
      <div className="relative w-full max-w-md bg-[#15152A] border border-[#2E2E4A] rounded-3xl p-6 shadow-2xl flex flex-col max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-[#2E2E4A]">
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#1E1E38] text-[#AEAECB] hover:text-white flex items-center justify-center transition-colors"
            aria-label={t('common.close')}
          >
            <X size={18} />
          </button>
          <h2 className="text-sm font-bold text-[#EDEDF5]">{t('contentReview.title')}</h2>
          <div className="w-9" />
        </div>

        <div className="space-y-4 my-5 text-start">
          <GlassCard padding="p-4" className="space-y-2">
            <h4 className="text-xs font-bold text-[#E4C368]">{t('contentReview.quranTitle')}</h4>
            <p className="text-xs text-[#C7C4D8] leading-relaxed">
              {t('contentReview.quranBefore')}
              <a
                href="https://tanzil.net"
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                className="underline text-[#E4C368]"
              >
                tanzil.net
              </a>
              {t('contentReview.quranAfter')}
            </p>
          </GlassCard>

          <GlassCard padding="p-4" className="space-y-2">
            <h4 className="text-xs font-bold text-[#E4C368]">{t('contentReview.hadithTitle')}</h4>
            <p className="text-xs text-[#C7C4D8] leading-relaxed">
              {t('contentReview.hadithBody')}
            </p>
          </GlassCard>

          <GlassCard padding="p-4" className="space-y-2">
            <h4 className="text-xs font-bold text-[#E4C368]">{t('contentReview.scholarsTitle')}</h4>
            <p className="text-xs text-[#C7C4D8] leading-relaxed">
              {t('contentReview.scholarsBody')}
            </p>
          </GlassCard>
        </div>

        <div className="pt-2 text-center">
          <span className="text-xs text-[#AEAECB]">
            {t('contentReview.total', { count: getAllBlessings().length })}
          </span>
        </div>
      </div>
    </div>
  );
};
