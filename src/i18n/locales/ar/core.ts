// Arabic UI strings: app shell, navigation, shared words, dates.
// Arabic is the source language. Keep these exactly as they were in the components.
export const app = {
  name: 'الحمد',
  documentTitle: 'الحمد — نعمةٌ كلَّ يوم',
  tagline: 'نعمةٌ كلَّ يوم',
  avatarLetter: 'ح',
  shareSignature: '— تطبيق «الحمد»'
};

export const nav = {
  home: 'الرئيسية',
  journey: 'رحلتي',
  journal: 'سجل الحمد',
  journalTab: 'سجل الحمد',
  consistency: 'المداومة',
  tasbih: 'المسبحة',
  hisn: 'حصن المسلم',
  settings: 'الإعدادات',
  about: 'عن التطبيق',
  bottomBar: 'شريط التنقل السفلي'
};

export const common = {
  next: 'التالي',
  back: 'رجوع',
  close: 'إغلاق',
  cancel: 'إلغاء',
  save: 'حفظ',
  delete: 'حذف',
  share: 'مشاركة',
  copy: 'نسخ',
  copied: 'تم النسخ',
  skip: 'تخطي',
  done: 'تم',
  later: 'لاحقًا',
  start: 'ابدأ',
  optional: 'اختياري',
  on: 'مفعّل',
  off: 'متوقف'
};

export const dates = {
  todayFallback: 'اليوم',
  hijriWithEra: '{{date}} هـ',
  // Not used in Arabic: the browser's Arabic Hijri month names are used as before.
  hijriMonths: [
    'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
    'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'
  ],
  weekdaysShortSatFirst: ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'],
  weekdaysSatFirst: ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة']
};
