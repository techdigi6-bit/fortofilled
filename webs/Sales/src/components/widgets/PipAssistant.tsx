import React, { useState } from 'react';
import { X, Send, Sparkles } from 'lucide-react';
import { useSales } from '../../context/SalesContext';
import { formatRupiah, formatPercent, formatCompactRupiah } from '../../utils/formatters';

interface ChatMsg {
  role: 'assistant' | 'user';
  text: string;
}

const SUGGESTIONS = [
  'Ringkasan target bulan ini',
  'Berapa pesanan butuh tindakan?',
  'Siapa pelanggan VIP teratas?',
  'Berapa rata-rata nilai order?',
];

export const PipAssistant: React.FC = () => {
  const {
    isAskAIOpen,
    setIsAskAIOpen,
    orders,
    customers,
    monthlyTarget,
  } = useSales();

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      text: 'Halo! Saya Pip, asisten penjualan NusantaraSales. Tanyakan ringkasan omzet, target, pesanan pending, atau pelanggan VIP Anda.',
    },
  ]);

  const buildReply = (question: string): string => {
    const q = question.toLowerCase();
    const pending = orders.filter((o) => o.status === 'pending' || o.status === 'processing');
    const targetPct = (monthlyTarget.totalAchieved / (monthlyTarget.totalTarget || 1)) * 100;
    const totalOrders = orders.length + 328;
    const aov = Math.round(monthlyTarget.totalAchieved / (totalOrders || 1));
    const topVip = [...customers].sort((a, b) => b.totalSpent - a.totalSpent)[0];

    if (q.includes('target') || q.includes('omzet') || q.includes('ringkasan')) {
      return `Realisasi ${monthlyTarget.monthName} saat ini ${formatRupiah(monthlyTarget.totalAchieved)} (${formatPercent(targetPct, 1)} dari target ${formatCompactRupiah(monthlyTarget.totalTarget)}). Sisa ${monthlyTarget.daysRemaining} hari, run-rate harian dibutuhkan ${formatRupiah(monthlyTarget.dailyRunRateRequired)}.`;
    }
    if (q.includes('pending') || q.includes('tindakan') || q.includes('proses') || q.includes('pesanan')) {
      return `Saat ini ada ${pending.length} pesanan yang menunggu tindakan (pending/processing). Anda bisa menandai dikirim langsung dari kartu Live Activity di Command Center.`;
    }
    if (q.includes('vip') || q.includes('pelanggan') || q.includes('teratas')) {
      if (!topVip) return 'Belum ada data pelanggan.';
      return `Pelanggan VIP teratas saat ini adalah ${topVip.name} (${topVip.city}) dengan total belanja ${formatRupiah(topVip.totalSpent)} dari ${topVip.ordersCount} transaksi.`;
    }
    if (q.includes('aov') || q.includes('rata-rata')) {
      return `Rata-rata nilai pesanan (AOV) saat ini sekitar ${formatRupiah(aov)} per transaksi dari total ${totalOrders} pesanan.`;
    }
    return `Berdasarkan data live: omzet ${formatCompactRupiah(monthlyTarget.totalAchieved)} (${formatPercent(targetPct, 1)} target), ${pending.length} pesanan menunggu tindakan, dan AOV ${formatRupiah(aov)}. Coba tanyakan tentang "target", "pesanan pending", atau "VIP".`;
  };

  const handleSend = (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text) return;
    setMessages((prev) => [
      ...prev,
      { role: 'user', text },
      { role: 'assistant', text: buildReply(text) },
    ]);
    setInput('');
  };

  return (
    <>
      {/* Floating Pip Robot Mascot Trigger */}
      {!isAskAIOpen && (
        <button
          onClick={() => setIsAskAIOpen(true)}
          className="fixed bottom-5 right-5 z-40 group cursor-pointer focus:outline-none"
          aria-label="Buka Pip AI Assistant (Ctrl+J)"
          title="Pip — Tanya Sales AI (Ctrl+J)"
        >
          <span
            className="absolute inset-0 rounded-full anim-pip-ping pointer-events-none"
            style={{ backgroundColor: 'var(--color-ai-bright)', opacity: 0.35 }}
          />
          <div
            className="relative w-13 h-13 rounded-2xl glass-pop flex items-center justify-center anim-pip-bob transition-transform group-hover:scale-105"
            style={{
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-on-primary)',
            }}
          >
            {/* Minimal geometric Pip face */}
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <rect x="4" y="6" width="20" height="16" rx="6" fill="currentColor" opacity="0.16" stroke="currentColor" strokeWidth="1.5" />
              <line x1="14" y1="2.5" x2="14" y2="6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="14" cy="2.5" r="1.5" fill="var(--color-ai-bright)" />
              <g className="anim-pip-blink">
                <circle cx="10.5" cy="13.5" r="1.8" fill="var(--color-ai-bright)" />
                <circle cx="17.5" cy="13.5" r="1.8" fill="var(--color-ai-bright)" />
              </g>
              <path d="M11 17.5C12.2 18.6 15.8 18.6 17 17.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </div>
        </button>
      )}

      {/* Ask AI Glass Panel */}
      {isAskAIOpen && (
        <div className="fixed bottom-5 right-5 z-[65] w-[calc(100vw-2.5rem)] sm:w-96 max-h-[75vh] glass-pop rounded-2xl flex flex-col overflow-hidden anim-pop-in">
          {/* Header */}
          <div
            className="px-4 py-3 border-b flex items-center justify-between"
            style={{ borderColor: 'var(--color-line)' }}
          >
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center"
                style={{
                  backgroundColor: 'var(--color-ai-soft)',
                  color: 'var(--color-ai)',
                  border: '1px solid var(--color-ai-line)',
                }}
              >
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--color-ink)' }}>
                  Pip · Sales AI
                  <span className="w-1.5 h-1.5 rounded-full anim-live-dot" style={{ backgroundColor: 'var(--color-ai-bright)' }} />
                </div>
                <div className="text-[10px]" style={{ color: 'var(--color-ink-3)' }}>
                  Analisis data penjualan real-time
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsAskAIOpen(false)}
              className="p-1.5 rounded-lg cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
              style={{ color: 'var(--color-ink-3)' }}
              aria-label="Tutup Pip Assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 max-h-80">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} anim-fade-in`}
              >
                <div
                  className="max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed"
                  style={
                    m.role === 'user'
                      ? {
                          backgroundColor: 'var(--color-primary)',
                          color: 'var(--color-on-primary)',
                        }
                      : {
                          backgroundColor: 'var(--color-surface-2)',
                          color: 'var(--color-ink)',
                          border: '1px solid var(--color-line)',
                        }
                  }
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          {/* Suggestions */}
          <div className="px-3 pb-2 flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => handleSend(s)}
                className="text-[10px] font-medium px-2.5 py-1 rounded-full cursor-pointer transition-all hover:scale-[1.03]"
                style={{
                  backgroundColor: 'var(--color-surface-2)',
                  border: '1px solid var(--color-line)',
                  color: 'var(--color-ink-2)',
                }}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-2.5 border-t flex items-center gap-2"
            style={{ borderColor: 'var(--color-line)' }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tanya tentang omzet, target, VIP…"
              className="flex-1 bg-transparent px-2.5 py-1.5 text-xs outline-none"
              style={{ color: 'var(--color-ink)' }}
            />
            <button
              type="submit"
              className="p-2 rounded-xl cursor-pointer transition-transform active:scale-95"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-on-primary)',
              }}
              aria-label="Kirim pertanyaan"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
