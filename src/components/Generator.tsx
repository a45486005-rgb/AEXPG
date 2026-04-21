import React, { useState, useEffect } from 'react';
import { Smartphone, IndianRupee, Link, Copy, Check, QrCode, Sparkles, ShieldCheck, History, Clock, ArrowUpRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, handleFirestoreError } from '../lib/firebase';
import { doc, setDoc, serverTimestamp, collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';

export default function Generator() {
  const [upiId, setUpiId] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [generatedLink, setGeneratedLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [transactions, setTransactions] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Master Key
  const MASTER_KEY = 'AKR_SECRET_2024';

  useEffect(() => {
    if (isUnlocked) {
      const q = query(collection(db, 'transactions'), orderBy('createdAt', 'desc'), limit(15));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setTransactions(docs);
      }, (err) => {
        console.error("Snapshot error:", err);
      });
      return () => unsubscribe();
    }
  }, [isUnlocked]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (secretKey === MASTER_KEY) {
      setIsUnlocked(true);
      setError('');
    } else {
      setError('Invalid Secret Key');
    }
  };

  const generateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!upiId || !amount) return;
    setIsSaving(true);

    try {
      const uniqueCode = Math.random().toString(36).substring(2, 10).toUpperCase();
      const transactionData = {
        upiId: upiId.trim(),
        amount: parseFloat(amount),
        note: note.trim() || `PAY-${uniqueCode}`,
        code: uniqueCode,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      await setDoc(doc(db, 'transactions', uniqueCode), transactionData);

      const params = new URLSearchParams({
        pa: transactionData.upiId,
        am: amount,
        tn: transactionData.note,
        code: uniqueCode
      });

      const link = `${window.location.origin}/pay?${params.toString()}`;
      setGeneratedLink(link);
      setError(''); // Clear any previous errors
    } catch (err: any) {
      console.error("Link generation failed:", err);
      setError('Connection Error: Could not save to database. Please check your internet.');
    } finally {
      setIsSaving(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className={`w-full transition-all duration-500 ease-in-out ${isUnlocked ? 'max-w-5xl grid md:grid-cols-2 gap-8' : 'max-w-md'}`}>
        <motion.div 
          layout
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass rounded-[32px] overflow-hidden shadow-2xl flex flex-col"
        >
          {/* Header */}
          <div className="p-8 pb-4 relative">
            <div className="absolute top-0 right-0 p-6 opacity-20 text-indigo-400">
              <QrCode size={80} />
            </div>
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-indigo-500/20 rounded-2xl border border-indigo-500/30">
                <Sparkles size={24} className="text-indigo-400" />
              </div>
              <div>
                <h1 className="text-2xl font-black tracking-tight text-white">SwiftPay</h1>
                <p className="text-indigo-300/60 text-xs font-semibold uppercase tracking-widest">Gateway Generator</p>
              </div>
            </div>
            <p className="text-slate-400 text-sm leading-relaxed">
              Generate professional encrypted payment links with instant UPI verification.
            </p>
          </div>

          <div className="p-8 pt-4">
            <AnimatePresence mode="wait">
              {!isUnlocked ? (
                <motion.div
                  key="lock"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-6"
                >
                  <div className="text-center py-4">
                    <div className="w-16 h-16 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4 text-indigo-400">
                      <ShieldCheck size={32} strokeWidth={1.5} />
                    </div>
                    <h2 className="text-xl font-bold text-white mb-1">Protected Area</h2>
                    <p className="text-slate-500 text-sm">Enter secret key to access generator</p>
                  </div>

                  <form onSubmit={handleUnlock} className="space-y-4">
                    <div className="space-y-2">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Secret Key</label>
                      <input
                        required
                        type="password"
                        className="w-full px-4 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:border-indigo-500/50 focus:bg-white/10 transition-all placeholder:text-slate-600"
                        placeholder="••••••••"
                        value={secretKey}
                        onChange={(e) => setSecretKey(e.target.value)}
                      />
                      {error && (
                        <motion.p 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="text-pink-500 text-[10px] font-bold uppercase tracking-wider mt-2 ml-1"
                        >
                          {error}
                        </motion.p>
                      )}
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="w-full btn-primary-gradient text-white font-bold py-4 rounded-2xl shadow-xl shadow-indigo-500/20"
                    >
                      Unlock Access
                    </motion.button>
                  </form>
                </motion.div>
              ) : !generatedLink ? (
                <motion.form 
                  key="form"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  onSubmit={generateLink} 
                  className="space-y-6"
                >
                <div className="space-y-2">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Payee UPI ID</label>
                  <div className="relative group">
                    <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors" size={18} />
                    <input
                      required
                      type="text"
                      className="w-full pl-12 pr-4 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:border-indigo-500/50 focus:bg-white/10 transition-all placeholder:text-slate-600"
                      placeholder="merchant.pay@okaxis"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Amount (INR)</label>
                  <div className="relative group">
                    <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors" size={18} />
                    <input
                      required
                      type="number"
                      step="0.01"
                      className="w-full pl-12 pr-4 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:border-indigo-500/50 focus:bg-white/10 transition-all placeholder:text-slate-600"
                      placeholder="0.00"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Reference Note</label>
                  <input
                    type="text"
                    className="w-full px-4 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:border-indigo-500/50 focus:bg-white/10 transition-all placeholder:text-slate-600"
                    placeholder="e.g. Portfolio Service"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>

                <motion.button
                  whileHover={{ scale: 1.02, translateY: -2 }}
                  whileTap={{ scale: 0.98 }}
                  disabled={isSaving}
                  className="w-full btn-primary-gradient text-white font-bold py-4 rounded-2xl shadow-xl shadow-indigo-500/20 flex items-center justify-center gap-2 text-lg mt-4 disabled:opacity-50"
                >
                  {isSaving ? (
                    <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <Link size={20} />
                      Generate Link
                    </>
                  )}
                </motion.button>
                {error && (
                  <motion.p 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-pink-500 text-[10px] font-bold uppercase tracking-wider mt-4 text-center"
                  >
                    {error}
                  </motion.p>
                )}
              </motion.form>
            ) : (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6"
              >
                <div className="p-6 bg-indigo-500/10 rounded-[24px] border border-indigo-500/20 text-center">
                  <div className="w-14 h-14 bg-indigo-500 rounded-2xl flex items-center justify-center text-white mx-auto mb-4 shadow-lg shadow-indigo-500/40">
                    <Check size={28} />
                  </div>
                  <h2 className="font-bold text-white text-lg">Gateway Ready!</h2>
                  <p className="text-sm text-indigo-300/70 mt-1">Link is ready to accept payments</p>
                </div>

                <div className="p-4 bg-white/5 border border-white/10 rounded-2xl break-all relative group overflow-hidden">
                   <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500"></div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 px-2">Generated URL</p>
                  <div className="flex items-center gap-2 px-2">
                    <p className="text-sm font-medium text-indigo-300 pr-10 line-clamp-2">{generatedLink}</p>
                    <button 
                      onClick={copyToClipboard}
                      className="absolute right-4 top-1/2 -translate-y-1/2 p-2.5 bg-white/10 border border-white/10 rounded-xl hover:bg-white/20 transition-all text-white active:scale-90"
                    >
                      {copied ? <Check size={18} className="text-emerald-400" /> : <Copy size={18} />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setGeneratedLink('')}
                    className="px-4 py-4 bg-white/5 border border-white/10 rounded-2xl font-bold text-slate-300 hover:bg-white/10 transition-colors"
                  >
                    Reset
                  </motion.button>
                  <motion.a
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    href={generatedLink}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-4 bg-white/10 border border-white/20 text-white text-center rounded-2xl font-bold hover:bg-white/20 transition-colors flex items-center justify-center gap-2"
                  >
                    Preview
                    <Sparkles size={16} />
                  </motion.a>
                </div>
              </motion.div>
            )}
            </AnimatePresence>
          </div>
        </motion.div>
        
        {/* Transaction History Panel - Only show when unlocked */}
        <AnimatePresence>
          {isUnlocked && (
            <motion.div
               initial={{ opacity: 0, x: 20 }}
               animate={{ opacity: 1, x: 0 }}
               exit={{ opacity: 0, x: 20 }}
               className="glass rounded-[32px] p-8 overflow-hidden shadow-2xl flex flex-col h-[500px] md:h-full"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-500/10 rounded-xl">
                    <History className="text-indigo-400" size={20} />
                  </div>
                  <h2 className="text-xl font-bold text-white">Recent Activity</h2>
                </div>
                <div className="flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 rounded-full">
                  <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Live</span>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                {transactions.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center opacity-30">
                      <Clock size={48} className="mb-4 text-slate-600" />
                      <p className="text-sm font-bold uppercase tracking-widest text-slate-500">No Transactions</p>
                   </div>
                ) : (
                  transactions.map((tx) => (
                    <div key={tx.id} className="p-4 bg-white/5 border border-white/5 rounded-2xl group hover:bg-white/10 transition-all border-l-4 border-l-indigo-500">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{tx.id}</p>
                          <p className="text-xs text-slate-400 truncate max-w-[120px]">{tx.upiId}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-black text-white">₹{tx.amount.toFixed(2)}</p>
                          <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${tx.status === 'paid' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                            {tx.status}
                          </span>
                        </div>
                      </div>
                      <div className="flex justify-between items-center bg-black/20 p-2 rounded-lg mt-3">
                        <p className="text-[10px] text-slate-500 truncate italic">"{tx.note}"</p>
                        <button 
                           onClick={() => {
                              const params = new URLSearchParams({
                                pa: tx.upiId,
                                am: tx.amount.toString(),
                                tn: tx.note,
                                code: tx.code
                              });
                              const link = `${window.location.origin}/pay?${params.toString()}`;
                              navigator.clipboard.writeText(link);
                           }}
                           className="p-1 px-2 text-[10px] bg-white/5 border border-white/10 rounded flex items-center gap-1 text-slate-400 hover:text-white"
                        >
                           <Copy size={10} /> Link
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="md:col-span-2">
          <p className="text-center mt-6 text-slate-500 text-[10px] font-bold uppercase tracking-[0.4em] opacity-50">
            Encrypted P2P Payment Network • Powered by AKR DEVELOPER
          </p>
        </div>
      </div>
    </div>
  );
}
