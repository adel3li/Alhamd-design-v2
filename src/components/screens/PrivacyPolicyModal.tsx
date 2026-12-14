import React from 'react';
import { X, ShieldCheck } from 'lucide-react';
import { GlassCard } from '../common/GlassCard';
import { useLang } from '../../i18n';

interface PrivacyPolicyModalProps {
  onClose: () => void;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({ onClose }) => {
  const { t, dir } = useLang();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in" dir={dir}>
      <div className="relative w-full max-w-lg bg-[#15152A] border border-[#2E2E4A] rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-[#2E2E4A]">
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#1E1E38] text-[#AEAECB] hover:text-white flex items-center justify-center transition-colors"
            aria-label={t('common.close')}
          >
            <X size={18} />
          </button>
          <h2 className="text-sm font-bold text-[#EDEDF5]">{t('privacy.title')}</h2>
          <div className="w-9" />
        </div>

        <div className="space-y-5 my-5 text-start text-xs leading-relaxed text-[#C7C4D8]">
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
            <ShieldCheck size={18} />
            <span>{t('privacy.headline')}</span>
          </div>

          <p>
            {t('privacy.intro')}
          </p>

          <GlassCard padding="p-4" className="space-y-2">
            <h4 className="text-xs font-bold text-[#EDEDF5]">{t('privacy.s1Title')}</h4>
            <p>
              {t('privacy.s1Body')}
            </p>
          </GlassCard>

          <GlassCard padding="p-4" className="space-y-2">
            <h4 className="text-xs font-bold text-[#EDEDF5]">{t('privacy.s2Title')}</h4>
            <p>
              {t('privacy.s2Body')}
            </p>
          </GlassCard>

          <GlassCard padding="p-4" className="space-y-2">
            <h4 className="text-xs font-bold text-[#EDEDF5]">{t('privacy.s3Title')}</h4>
            <p>
              {t('privacy.s3Body')}
            </p>
          </GlassCard>

          <p className="text-[11px] text-[#AEAECB]">
            {t('privacy.updated')}
          </p>
        </div>
      </div>
    </div>
  );
};
