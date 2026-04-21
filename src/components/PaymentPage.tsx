import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import { IndianRupee, ShieldCheck, BadgeCheck, CheckCircle2, Copy, AlertCircle, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, handleFirestoreError } from '../lib/firebase';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

export default function PaymentPage() {
  const [searchParams] = useSearchParams();
  const [paymentDone, setPaymentDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isPaidLocally, setIsPaidLocally] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  const pa = searchParams.get('pa') || '';
  const am = searchParams.get('am') || '0';
  const tn = searchParams.get('tn') || 'Payment';
  const code = searchParams.get('code') || '';

  useEffect(() => {
    async function checkStatus() {
      if (!code) {
        setIsLoading(false);
        return;
      }
      try {
        const docRef = doc(db, 'transactions', code);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists() && docSnap.data().status === 'paid') {
          setIsPaidLocally(true);
          setPaymentDone(true);
        }
      } catch (err: any) {
        console.error("Error checking status:", err);
      } finally {
        setIsLoading(false);
      }
    }
    checkStatus();
  }, [code]);

  const handlePaid = async () => {
    if (!code) {
      setPaymentDone(true);
      return;
    }
    
    setIsUpdating(true);
    try {
      const docRef = doc(db, 'transactions', code);
      await updateDoc(docRef, {
        status: 'paid',
        updatedAt: serverTimestamp()
      });
      setPaymentDone(true);
    } catch (err: any) {
      handleFirestoreError(err, 'update', `transactions/${code}`);
    } finally {
      setIsUpdating(false);
    }
  };

  const copyUpi = () => {
    navigator.clipboard.writeText(pa);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // UPI Intent URL
  const upiUrl = `upi://pay?pa=${pa}&pn=Payee&am=${am}&cu=INR&tn=${tn}`;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-4 text-slate-500">
           <Loader2 className="animate-spin text-indigo-400" size={40} />
           <p className="text-[10px] font-bold uppercase tracking-[0.3em]">Validating Session...</p>
        </div>
      </div>
    );
  }

  if (!pa) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center glass p-8 rounded-3xl border border-white/10">
          <p className="text-slate-400">Invalid Payment Link.</p>
          <a href="/" className="text-indigo-400 font-bold mt-4 inline-block hover:underline">Return to Generator</a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <AnimatePresence mode="wait">
          {!paymentDone ? (
            <motion.div
              key="payment"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="glass rounded-[32px] overflow-hidden shadow-2xl border border-white/10"
            >
              {/* Header */}
              <div className="p-6 pb-2 flex justify-between items-center">
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Receipt ID</p>
                  <p className="font-mono text-xs text-indigo-300">{code || 'REF-82931'}</p>
                </div>
                <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-full border border-white/10 backdrop-blur-md">
                  <ShieldCheck size={14} className="text-indigo-400" />
                  <span className="text-[10px] font-bold text-white uppercase tracking-wider">Secure</span>
                </div>
              </div>

              <div className="p-8">
                {/* Amount Section */}
                <div className="text-center mb-10">
                  <p className="text-slate-500 text-xs font-bold uppercase tracking-[0.2em] mb-4">Requesting Payment</p>
                  <div className="flex items-center justify-center gap-1 text-white">
                    <IndianRupee size={32} strokeWidth={3} className="text-indigo-400" />
                    <span className="text-6xl font-black tabular-nums tracking-tighter">{parseFloat(am).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <motion.div 
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400 bg-white/5 py-2.5 px-5 rounded-xl w-fit mx-auto cursor-pointer border border-white/10 hover:bg-white/10 transition-all" 
                    onClick={copyUpi}
                  >
                    <p className="font-mono font-medium">{pa}</p>
                    {copied ? <CheckCircle2 size={16} className="text-emerald-400" /> : <Copy size={14} className="text-slate-600" />}
                  </motion.div>
                </div>

                {/* QR Section */}
                <div className="bg-white/5 p-6 rounded-3xl border border-white/10 flex flex-col items-center mb-8 relative group overflow-hidden">
                   <div className="absolute inset-0 bg-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  <div className="bg-white p-3 rounded-2xl shadow-xl shadow-black/20 mb-4 scale-110">
                    <QRCodeCanvas 
                      value={upiUrl} 
                      size={160}
                      level="H"
                      includeMargin={false}
                    />
                  </div>
                  <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-[0.2em] mt-2">Scan & Pay via UPI</p>
                </div>

                {/* Intent Buttons */}
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <motion.a
                      whileHover={{ scale: 1.02, translateY: -2 }}
                      whileTap={{ scale: 0.98 }}
                      href={upiUrl}
                      className="bg-purple-600/20 text-purple-200 border border-purple-500/30 flex items-center justify-center gap-3 py-4 rounded-2xl font-bold shadow-lg hover:bg-purple-600/30 transition-all text-sm"
                    >
                      <div className="w-6 h-6 bg-purple-600 rounded-lg flex items-center justify-center text-[10px] text-white">PP</div>
                      PhonePe
                    </motion.a>
                    <motion.a
                      whileHover={{ scale: 1.02, translateY: -2 }}
                      whileTap={{ scale: 0.98 }}
                      href={upiUrl}
                      className="bg-sky-500/20 text-sky-200 border border-sky-500/30 flex items-center justify-center gap-3 py-4 rounded-2xl font-bold shadow-lg hover:bg-sky-500/30 transition-all text-sm"
                    >
                      <div className="w-6 h-6 bg-sky-500 rounded-lg flex items-center justify-center text-[10px] text-white">PY</div>
                      Paytm
                    </motion.a>
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handlePaid}
                    className="w-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 py-4 rounded-2xl font-bold hover:bg-emerald-500/30 transition-all flex items-center justify-center gap-2 group shadow-xl shadow-emerald-500/5 mb-2"
                  >
                    <BadgeCheck size={20} className="group-hover:rotate-12 transition-transform" />
                    {isUpdating ? 'Updating...' : 'Confirm Payment Status'}
                  </motion.button>
                </div>

                <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-center gap-8 opacity-30 grayscale invert brightness-200">
                  <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/UPI-Logo-vector.svg/1200px-UPI-Logo-vector.svg.png" className="h-4" referrerPolicy="no-referrer" />
                  <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/c/c7/Google_Pay_Logo.svg/2560px-Google_Pay_Logo.svg.png" className="h-4" referrerPolicy="no-referrer" />
                </div>
              </div>
            </motion.div>
          ) : isPaidLocally ? (
            <motion.div
              key="expired"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass rounded-[32px] p-12 text-center border border-white/10"
            >
              <div className="w-24 h-24 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-[32px] flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-amber-500/20">
                <AlertCircle size={48} strokeWidth={2.5} />
              </div>
              <h2 className="text-3xl font-black text-white mb-3 tracking-tight">Link Expired</h2>
              <p className="text-slate-400 text-sm mb-10 px-4 leading-relaxed">
                This payment link has already been completed or marked as paid. If you believe this is an error, please ask the merchant for a new link.
              </p>
              
              <div className="bg-white/5 rounded-3xl p-6 border border-white/10 mb-10 flex flex-col items-center opacity-50 grayscale">
                <p className="text-[10px] uppercase font-bold text-slate-500 mb-6 tracking-[0.3em]">Previous Transaction</p>
                <div className="w-full space-y-4">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-500 font-medium">Final Amount</span>
                    <span className="font-black text-white text-lg">₹{am}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-500 font-medium">Reference</span>
                    <span className="font-mono font-bold text-white uppercase tracking-wider">{code}</span>
                  </div>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => window.close()}
                className="w-full bg-white/5 border border-white/10 text-white py-4 rounded-2xl font-bold hover:bg-white/10 transition-all text-lg"
              >
                Close Gateway
              </motion.button>
            </motion.div>
          ) : (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass rounded-[32px] p-12 text-center border border-white/10"
            >
              <div className="w-24 h-24 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-[32px] flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-emerald-500/20">
                <CheckCircle2 size={48} strokeWidth={2.5} />
              </div>
              <h2 className="text-3xl font-black text-white mb-3 tracking-tight">Payment Reported!</h2>
              <p className="text-slate-400 text-sm mb-4 px-4 leading-relaxed font-semibold">The transaction status has been successfully logged.</p>
              <p className="text-indigo-400 text-xs font-bold mb-8 px-4 uppercase tracking-widest leading-relaxed">thank you for choosing us we are happy to serve you</p>
              
              <div className="bg-white/5 rounded-3xl p-6 border border-white/10 mb-10 flex flex-col items-center">
                <p className="text-[10px] uppercase font-bold text-slate-500 mb-6 tracking-[0.3em]">Confirmation Summary</p>
                <div className="w-full space-y-4">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-500 font-medium">Final Amount</span>
                    <span className="font-black text-white text-lg">₹{am}</span>
                  </div>
                  <div className="w-full h-px bg-white/5"></div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-500 font-medium">Recipient</span>
                    <span className="font-mono text-indigo-300">{pa}</span>
                  </div>
                   <div className="w-full h-px bg-white/5"></div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-500 font-medium">Reference</span>
                    <span className="font-mono font-bold text-white uppercase tracking-wider">{code}</span>
                  </div>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => window.close()}
                className="w-full btn-primary-gradient text-white py-4 rounded-2xl font-bold shadow-xl shadow-indigo-500/20 text-lg mb-8"
              >
                Finished
              </motion.button>
              <div className="pt-2">
                <p className="text-[10px] font-black text-slate-700 tracking-[0.6em] uppercase">AKR DEVELOPER</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
