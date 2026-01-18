'use client';

import { useState, useEffect, useCallback } from 'react';
import { getMarketsData, summarizeEvent, getReviewsAction, saveReviewAction } from './actions';
import { Sparkles, BarChart3, AlertTriangle, ExternalLink, ShieldCheck, RefreshCcw, Wifi, WifiOff, Users, MessageSquare, Send, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import VideoRecorder from '@/components/VideoRecorder';

export default function Home() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [summarizing, setSummarizing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isLive, setIsLive] = useState(true);

  // Review state
  const [activeTab, setActiveTab] = useState<'analysis' | 'community'>('analysis');
  const [reviews, setReviews] = useState<any[]>([]);
  const [newReviewText, setNewReviewText] = useState('');
  const [newReviewVideo, setNewReviewVideo] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [username, setUsername] = useState('Predictor_' + Math.floor(Math.random() * 1000));

  const fetchData = useCallback(async (isInitial = false) => {
    if (isInitial) setLoading(true);
    const res = await getMarketsData();
    if (res.error) {
      setError(res.error);
    } else {
      setEvents(res.events || []);
      setLastUpdated(new Date());
      setError(null);
    }
    if (isInitial) setLoading(false);
  }, []);

  useEffect(() => {
    fetchData(true);
    let interval: NodeJS.Timeout;
    if (isLive) interval = setInterval(() => fetchData(), 10000);
    return () => { if (interval) clearInterval(interval); };
  }, [isLive, fetchData]);

  const loadReviews = async (eventId: string) => {
    const res = await getReviewsAction(eventId);
    if (res.reviews) setReviews(res.reviews);
  };

  const handleSummarize = async (event: any) => {
    setSummarizing(true);
    setSelectedEvent(event);
    setActiveTab('analysis');
    setSummary(null);
    loadReviews(event.event_ticker);
    try {
      const res = await summarizeEvent(event.event_ticker, event.title, event.category);
      if (res.summary) setSummary(res.summary);
      else if (res.error) setSummary(`Error: ${res.error}`);
    } catch (err) {
      setSummary("An error occurred.");
    } finally {
      setSummarizing(false);
    }
  };

  const handlePostReview = async () => {
    if (!newReviewText && !newReviewVideo) return;
    setIsSubmittingReview(true);
    try {
      const res = await saveReviewAction({
        eventId: selectedEvent.event_ticker,
        user: username,
        text: newReviewText,
        videoUrl: newReviewVideo
      });
      if (res.review) {
        setReviews([res.review, ...reviews]);
        setNewReviewText('');
        setNewReviewVideo('');
      }
    } catch (err) {
      alert("Failed to post review");
    } finally {
      setIsSubmittingReview(false);
    }
  };

  return (
    <main className="min-h-screen p-8 md:p-16 relative">
      <div className="animated-bg">
        <div className="blob" style={{ top: '10%', left: '10%' }}></div>
        <div className="blob" style={{ bottom: '10%', right: '10%', animationDelay: '-5s' }}></div>
      </div>

      <header className="max-w-7xl mx-auto mb-16 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-5xl font-bold mb-2 flex items-center gap-3">
            <span className="text-gradient">Kalshi</span>
            <span className="text-white/50 font-light">|</span>
            <span>Summarizer</span>
          </h1>
          <div className="flex items-center gap-4">
            <p className="text-white/60 text-lg">AI Analysis & Community Signals</p>
            <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold transition-all ${isLive ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
              <span className={`w-2 h-2 rounded-full ${isLive ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`}></span>
              {isLive ? 'LIVE' : 'PAUSED'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-4">
          <div className="glass-card px-4 py-2 flex items-center gap-3 border-white/10">
            <span className="text-sm font-mono text-primary">{lastUpdated.toLocaleTimeString()}</span>
            <button onClick={() => fetchData()} className="p-1 hover:bg-white/10 rounded transition-colors">
              <RefreshCcw className="w-4 h-4" />
            </button>
          </div>
          <button onClick={() => setIsLive(!isLive)} className="glass-card px-4 py-2 flex items-center gap-2 transition-all hover:border-primary/50 border-white/10">
            {isLive ? <Wifi className="w-4 h-4 text-primary" /> : <WifiOff className="w-4 h-4 text-white/40" />}
            <span className="text-sm font-medium">Auto-Sync</span>
          </button>
        </div>
      </header>

      {error ? (
        <div className="max-w-2xl mx-auto glass-card p-12 text-center border-white/5">
          <AlertTriangle className="w-16 h-16 text-yellow-500 mx-auto mb-6" />
          <h2 className="text-2xl font-semibold mb-4 text-white">Credentials Required</h2>
          <p className="text-white/70 mb-8">Please check your <code>.env.local</code> file for Kalshi API keys.</p>
        </div>
      ) : loading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-primary"></div>
        </div>
      ) : (
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {events.map((event, idx) => (
            <motion.div
              key={event.event_ticker || idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="glass-card p-6 flex flex-col h-full group"
            >
              <div className="flex justify-between items-start mb-4">
                <span className="bg-primary/10 text-primary text-[10px] font-bold px-3 py-1 rounded-full border border-primary/20 uppercase tracking-widest">{event.category}</span>
                <Users className="w-5 h-5 text-white/30" />
              </div>
              <h3 className="text-xl font-bold mb-3 leading-tight group-hover:text-primary transition-colors">{event.title}</h3>
              <p className="text-white/50 text-sm mb-6 flex-grow line-clamp-3 leading-relaxed">{event.subtitle}</p>

              <div className="mt-auto pt-4 border-t border-white/5 flex flex-col gap-4">
                <button onClick={() => handleSummarize(event)} className="glow-btn w-full flex items-center justify-center gap-2 text-sm">
                  <Sparkles className="w-4 h-4" /> View Analysis & Community
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Main Feature Modal */}
      <AnimatePresence>
        {selectedEvent && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, y: 40 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 40 }}
              className="glass-card w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col border-white/20"
            >
              {/* Modal Header */}
              <div className="p-8 pb-0 border-b border-white/10">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <span className="text-primary text-xs font-bold uppercase tracking-widest mb-2 block">{selectedEvent.category}</span>
                    <h2 className="text-3xl font-black">{selectedEvent.title}</h2>
                  </div>
                  <button onClick={() => setSelectedEvent(null)} className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl transition-all border border-white/10">
                    <svg className="w-6 h-6 border-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>

                {/* Tabs */}
                <div className="flex gap-8">
                  <button
                    onClick={() => setActiveTab('analysis')}
                    className={`pb-4 text-sm font-bold uppercase tracking-widest transition-all relative ${activeTab === 'analysis' ? 'text-primary' : 'text-white/40 hover:text-white/60'}`}
                  >
                    AI Analysis
                    {activeTab === 'analysis' && <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-t-full" />}
                  </button>
                  <button
                    onClick={() => setActiveTab('community')}
                    className={`pb-4 text-sm font-bold uppercase tracking-widest transition-all relative ${activeTab === 'community' ? 'text-primary' : 'text-white/40 hover:text-white/60'}`}
                  >
                    Community Signals
                    {activeTab === 'community' && <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-t-full" />}
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="flex-grow overflow-y-auto p-8">
                {activeTab === 'analysis' ? (
                  <div className="space-y-8">
                    {summarizing ? (
                      <div className="py-24 text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary mx-auto mb-6"></div>
                        <h3 className="text-xl font-bold">Gemini is analyzing...</h3>
                      </div>
                    ) : (
                      <div className="bg-white/5 rounded-3xl p-8 border border-white/10 leading-relaxed text-white/90 prose prose-invert max-w-none">
                        {summary && <div dangerouslySetInnerHTML={{ __html: summary.replace(/\n\n/g, '<br/><br/>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/### (.*?)/g, '<h3 class="text-2xl font-bold mb-4">$1</h3>') }} />}
                      </div>
                    )}
                    <a href={`https://kalshi.com/markets/${selectedEvent.event_ticker}`} target="_blank" className="glow-btn block text-center py-5 text-lg font-bold">Trade this Prediction</a>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
                    {/* Review Form */}
                    <div className="space-y-6">
                      <h4 className="text-xl font-bold flex items-center gap-2">
                        <MessageSquare className="w-5 h-5 text-primary" /> Post your Signal
                      </h4>
                      <div className="space-y-4">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                            <User className="w-5 h-5 text-primary" />
                          </div>
                          <span className="font-mono text-sm text-white/60">{username}</span>
                        </div>
                        <VideoRecorder onRecordingComplete={setNewReviewVideo} />
                        <textarea
                          value={newReviewText}
                          onChange={(e) => setNewReviewText(e.target.value)}
                          placeholder="What's your take on this market?"
                          className="w-full h-32 bg-white/5 border border-white/10 rounded-2xl p-4 focus:outline-none focus:border-primary/50 transition-all resize-none text-white"
                        />
                        <button
                          onClick={handlePostReview}
                          disabled={isSubmittingReview || (!newReviewText && !newReviewVideo)}
                          className="glow-btn w-full flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          <Send className="w-4 h-4" /> {isSubmittingReview ? 'Posting...' : 'Post Signal'}
                        </button>
                      </div>
                    </div>

                    {/* Review List */}
                    <div className="space-y-6">
                      <h4 className="text-xl font-bold flex items-center gap-2">
                        <Users className="w-5 h-5 text-primary" /> Recent Community Signals
                      </h4>
                      <div className="space-y-4 h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                        {reviews.length === 0 ? (
                          <div className="text-center py-20 bg-white/5 rounded-3xl border border-white/5">
                            <p className="text-white/30 italic">No signals yet. Be the first!</p>
                          </div>
                        ) : (
                          reviews.map((r) => (
                            <div key={r.id} className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4">
                              <div className="flex justify-between items-center text-xs">
                                <span className="font-bold text-primary">{r.user}</span>
                                <span className="text-white/30">{new Date(r.timestamp).toLocaleDateString()}</span>
                              </div>
                              {r.text && <p className="text-white/80 leading-relaxed italic">"{r.text}"</p>}
                              {r.videoUrl && (
                                <video src={r.videoUrl} controls className="w-full rounded-xl border border-white/10" />
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
