import React, { useState } from 'react';
import { X, Check, Copy, Database, Globe, ShieldCheck, Rocket } from 'lucide-react';
import { FIREBASE_PROJECT_ID, FIREBASE_DATABASE_ID } from '../firebase';

interface FirebaseGuideModalProps {
  onClose: () => void;
}

export const FirebaseGuideModal: React.FC<FirebaseGuideModalProps> = ({ onClose }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const deployCommands = `npm install
npm run build
npx firebase-tools login
npx firebase-tools deploy --only hosting`;

  const hostingUrl = `https://${FIREBASE_PROJECT_ID}.web.app`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-gradient-to-b from-slate-900 via-[#101524] to-[#0b0e14] border border-slate-700/80 shadow-2xl p-6 sm:p-10 space-y-6 my-6">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="space-y-2 border-b border-slate-800 pb-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold uppercase tracking-wider">
            <Database className="w-3.5 h-3.5" />
            <span>FIREBASE ПІДКЛЮЧЕНО ТА АКТИВНО</span>
          </div>
          <h2 className="font-athletic text-2xl sm:text-3xl font-extrabold uppercase text-white tracking-wide">
            БАЗА ДАНИХ FIREBASE ТА ПУБЛІКАЦІЯ НА FIREBASE HOSTING
          </h2>
          <p className="text-slate-300 text-xs sm:text-sm">
            Усі команди, матчі, результати, таблиця, нагороди MVP та новини зберігаються в хмарній базі Firestore і синхронізуються на всіх пристроях у реальному часі.
          </p>
        </div>

        <div className="space-y-5 text-sm text-slate-300 leading-relaxed">
          {/* Active Firebase Connection */}
          <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
            <h3 className="font-athletic text-xl font-bold uppercase text-orange-400 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5" />
              <span>ПІДКЛЮЧЕНИЙ ПРОЄКТ FIREBASE</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block mb-1">ID проєкту Firebase:</span>
                <code className="text-orange-300 font-mono font-bold break-all">{FIREBASE_PROJECT_ID}</code>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block mb-1">База даних Firestore:</span>
                <code className="text-emerald-400 font-mono font-bold break-all">{FIREBASE_DATABASE_ID}</code>
              </div>
            </div>
            <p className="text-xs text-slate-400">
              Правила безпеки Firestore вже розгорнуті: читати сайт можуть усі відвідувачі, а вносити зміни може лише авторизований адміністратор через Google-акаунт.
            </p>
          </div>

          {/* Publish directly to Firebase Hosting */}
          <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
            <h3 className="font-athletic text-xl font-bold uppercase text-orange-400 flex items-center gap-2">
              <Rocket className="w-5 h-5" />
              <span>ПУБЛІКАЦІЯ НА ПОСТІЙНУ АДРЕСУ FIREBASE HOSTING</span>
            </h3>
            <p className="text-xs text-slate-300">
              Конфігурацію хостингу (<code className="text-orange-300">firebase.json</code> та <code className="text-orange-300">.firebaserc</code>) вже додано до проєкту. Якщо хочете розмістити сайт окремо на безкоштовному домені Firebase (<code className="text-orange-300">{hostingUrl}</code>), виконайте на комп&apos;ютері в папці проєкту:
            </p>

            <div className="relative p-3.5 bg-black/90 rounded-xl font-mono text-xs text-emerald-400 border border-slate-800">
              <pre className="overflow-x-auto">{deployCommands}</pre>
              <button
                type="button"
                onClick={() => copyToClipboard(deployCommands, 'deploy')}
                className="absolute top-2.5 right-2.5 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded text-[11px] font-sans font-bold flex items-center gap-1"
              >
                {copiedKey === 'deploy' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>Копіювати</span>
              </button>
            </div>
          </div>

          {/* Free Limits */}
          <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
            <h3 className="font-athletic text-xl font-bold uppercase text-orange-400 flex items-center gap-2">
              <Globe className="w-5 h-5" />
              <span>БЕЗКОШТОВНІ ЛІМІТИ SPARK PLAN</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                <div className="font-athletic text-xl font-bold text-orange-400">50,000</div>
                <div className="text-[10px] text-slate-400 uppercase">Читань / день</div>
              </div>
              <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                <div className="font-athletic text-xl font-bold text-orange-400">20,000</div>
                <div className="text-[10px] text-slate-400 uppercase">Записів / день</div>
              </div>
              <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                <div className="font-athletic text-xl font-bold text-orange-400">1 ГБ</div>
                <div className="text-[10px] text-slate-400 uppercase">Збережених даних</div>
              </div>
              <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                <div className="font-athletic text-xl font-bold text-orange-400">10 ГБ</div>
                <div className="text-[10px] text-slate-400 uppercase">Трафіку / місяць</div>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors shadow-lg"
          >
            Закрити
          </button>
        </div>
      </div>
    </div>
  );
};
