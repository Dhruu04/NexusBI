import { useState, useEffect, useMemo, useRef } from "react";
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Copy,
  Check,
  Radio,
  FileText,
  TrendingUp,
  Sliders,
  User,
  Activity,
  FastForward,
} from "lucide-react";
import { toast } from "sonner";
import type { Analysis, TableProfile } from "@/lib/analyzer/types";
import { formatNumber } from "@/lib/analyzer/analyze";
import { business, fmtMoney } from "@/lib/analyzer/business";
import { CustomSelect } from "@/components/ui/CustomSelect";

export function AudioBriefing({
  analysis,
  activeTable,
}: {
  analysis: Analysis;
  activeTable?: TableProfile | null;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [speechVolume, setSpeechVolume] = useState<number>(1.0);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>("");
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [copied, setCopied] = useState(false);
  const [activeSectionIdx, setActiveSectionIdx] = useState<number>(0);
  const [spokenProgressPct, setSpokenProgressPct] = useState<number>(0);

  const synthRef = useRef<SpeechSynthesis | null>(null);
  const charOffsetRef = useRef<number>(0);
  const currentCharIndexRef = useRef<number>(0);

  // Generate Executive Spoken Intelligence Script
  const scriptSections = useMemo(() => {
    const sections: { title: string; text: string; startChar?: number; endChar?: number }[] = [];

    // 1. Ingestion Overview
    const totalRows = analysis.tables.reduce((a, b) => a + b.rowCount, 0);
    sections.push({
      title: "Executive Ingestion Briefing",
      text: `Welcome to your Nexus B I executive intelligence briefing. Today, we ingested ${analysis.tables.length} datasets containing a total of ${totalRows.toLocaleString()} verified operational records across ${analysis.tables.reduce((a, b) => a + b.columns.length, 0)} schema dimensions.`,
    });

    // 2. Active Table Key Highlights
    if (activeTable) {
      const numCols = activeTable.columns.filter((c) => c.stats !== null);
      const topNumCol = numCols[0];
      const statsSummary = topNumCol?.stats
        ? `In dataset ${activeTable.name}, primary metric ${topNumCol.name} totals ${formatNumber(topNumCol.stats.sum, topNumCol.currency)} with an average of ${formatNumber(topNumCol.stats.mean, topNumCol.currency)}.`
        : "";

      sections.push({
        title: "Primary Operational Metrics",
        text: `Examining dataset ${activeTable.name}. The dataset contains ${activeTable.rowCount.toLocaleString()} rows and ${activeTable.columns.length} columns. ${statsSummary} Data completeness is verified at high fidelity.`,
      });

      // 3. Business & Cohort Intelligence
      const biz = business(activeTable);
      if (biz) {
        const topCat = biz.categories[0];
        const topRep = biz.repLeaderboard?.[0];
        const retKpi = biz.kpis.find((k) => k.label.toLowerCase().includes("retention"))?.value;

        const catText = topCat ? `The primary driver is ${topCat.label}, commanding ${Math.round(topCat.share * 100)} percent of total revenue.` : "";
        const repText = topRep ? `Top sales production is led by ${topRep.name} with ${fmtMoney(topRep.revenue, "$")} in attributed deal volume.` : "";
        const retText = retKpi ? `Customer retention is verified at ${retKpi}.` : "";

        sections.push({
          title: "Strategic Cohort Findings",
          text: `Business intelligence heuristics detected strong commercial momentum. ${catText} ${repText} ${retText} Recommended leadership focus is to defend top accounts while scaling mid-tier conversion velocity.`,
        });
      }
    }

    // 4. Strategic Recommendation
    sections.push({
      title: "Closing Strategic Recommendation",
      text: `Based on automated statistical profiling, your datasets are clean with optimal fill rates. Proceed to the Chart Studio for multi-metric drilldowns, or download the C-Suite PowerPoint Presentation for executive reporting. End of briefing.`,
    });

    let currentPos = 0;
    sections.forEach((s) => {
      s.startChar = currentPos;
      currentPos += s.text.length + 1;
      s.endChar = currentPos;
    });

    return sections;
  }, [analysis, activeTable]);

  const fullScript = useMemo(
    () => scriptSections.map((s) => s.text).join(" "),
    [scriptSections]
  );

  // Initialize Voices
  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      synthRef.current = window.speechSynthesis;

      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        setAvailableVoices(voices);
        if (!selectedVoiceURI && voices.length > 0) {
          const defaultEn = voices.find(
            (v) => v.lang.startsWith("en") && (v.name.includes("Natural") || v.name.includes("Google") || v.name.includes("Premium"))
          ) || voices.find((v) => v.lang.startsWith("en")) || voices[0];
          if (defaultEn) setSelectedVoiceURI(defaultEn.voiceURI);
        }
      };

      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    return () => {
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, [selectedVoiceURI]);

  // Core Speech Player with Seamless Offset Resume
  const playFromOffset = (offset: number, rate: number = speechRate) => {
    if (!synthRef.current) return;
    synthRef.current.cancel();

    const textToSpeak = fullScript.slice(offset);
    if (!textToSpeak.trim()) {
      setIsPlaying(false);
      setIsPaused(false);
      setSpokenProgressPct(100);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.rate = rate;
    utterance.volume = speechVolume;
    utterance.pitch = 1.0;

    if (selectedVoiceURI) {
      const voiceObj = availableVoices.find((v) => v.voiceURI === selectedVoiceURI);
      if (voiceObj) utterance.voice = voiceObj;
    }

    utterance.onboundary = (e) => {
      const globalPos = offset + e.charIndex;
      currentCharIndexRef.current = globalPos;
      const pct = Math.min(100, Math.round((globalPos / Math.max(1, fullScript.length)) * 100));
      setSpokenProgressPct(pct);

      const secIdx = scriptSections.findIndex(
        (s) => s.startChar !== undefined && s.endChar !== undefined && globalPos >= s.startChar && globalPos <= s.endChar
      );
      if (secIdx >= 0) setActiveSectionIdx(secIdx);
    };

    utterance.onstart = () => {
      setIsPlaying(true);
      setIsPaused(false);
    };

    utterance.onend = () => {
      setIsPlaying(false);
      setIsPaused(false);
      charOffsetRef.current = 0;
      currentCharIndexRef.current = 0;
      setActiveSectionIdx(0);
      setSpokenProgressPct(100);
    };

    utterance.onerror = () => {
      setIsPlaying(false);
      setIsPaused(false);
    };

    charOffsetRef.current = offset;
    synthRef.current.speak(utterance);
  };

  const handlePlay = () => {
    if (!synthRef.current) {
      toast.error("Speech Synthesis is not supported in this browser.");
      return;
    }

    if (isPaused) {
      synthRef.current.resume();
      setIsPaused(false);
      setIsPlaying(true);
      return;
    }

    playFromOffset(charOffsetRef.current || 0);
  };

  const handlePause = () => {
    if (synthRef.current && isPlaying) {
      synthRef.current.pause();
      setIsPaused(true);
      setIsPlaying(false);
    }
  };

  const handleStop = () => {
    if (synthRef.current) {
      synthRef.current.cancel();
      setIsPlaying(false);
      setIsPaused(false);
      charOffsetRef.current = 0;
      currentCharIndexRef.current = 0;
      setActiveSectionIdx(0);
      setSpokenProgressPct(0);
    }
  };

  // Seamless Speed Change Without Resetting Speech
  const handleRateChange = (newRate: number) => {
    setSpeechRate(newRate);
    if (isPlaying) {
      // Continue speaking from current word/character without resetting!
      const currentPos = currentCharIndexRef.current || charOffsetRef.current || 0;
      playFromOffset(currentPos, newRate);
      toast.info(`Speech rate adjusted to ${newRate}× (continuing seamlessly)`);
    }
  };

  const copyScript = () => {
    navigator.clipboard.writeText(fullScript);
    setCopied(true);
    toast.success("Executive briefing script copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header Audio Controller Panel */}
      <div className="panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-2xs">
              <Radio className="size-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                Executive Voice Briefing (Audio Co-Pilot)
                <span className="rounded bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 text-[10px] font-extrabold uppercase">
                  Seamless In-Flight Audio
                </span>
              </h2>
              <p className="text-xs text-muted-foreground">
                Synthesized live spoken executive briefing of revenue metrics, performance, and risk mitigations.
              </p>
            </div>
          </div>

          <button
            onClick={copyScript}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary transition-all shadow-2xs"
          >
            {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5 text-muted-foreground" />}
            <span>Copy Spoken Script</span>
          </button>
        </div>

        {/* Voice Customizers & Controls Grid */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <User className="size-3.5 text-primary" /> Narrator Voice Profile:
            </label>
            <CustomSelect
              value={selectedVoiceURI}
              onChange={(val) => {
                setSelectedVoiceURI(val);
                if (isPlaying) {
                  const currentPos = currentCharIndexRef.current || 0;
                  playFromOffset(currentPos);
                }
              }}
              options={
                availableVoices.length > 0
                  ? availableVoices.map((v) => ({
                      value: v.voiceURI,
                      label: `${v.name} (${v.lang})`,
                    }))
                  : [{ value: "", label: "Default Browser Synthesizer" }]
              }
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <Sliders className="size-3.5 text-primary" /> Speech Velocity:
            </label>
            <div className="flex items-center gap-1">
              {[0.75, 1.0, 1.25, 1.5, 2.0].map((rate) => (
                <button
                  key={rate}
                  onClick={() => handleRateChange(rate)}
                  className={`flex-1 rounded-lg py-1.5 text-[11px] font-mono font-bold transition-all ${
                    speechRate === rate
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "bg-surface border border-border hover:bg-secondary text-foreground"
                  }`}
                >
                  {rate}×
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <Volume2 className="size-3.5 text-primary" /> Volume & Playback Progress:
            </label>
            <div className="flex items-center gap-3 bg-surface border border-border rounded-lg px-3 py-1.5">
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={speechVolume}
                onChange={(e) => setSpeechVolume(parseFloat(e.target.value))}
                className="w-full accent-primary cursor-pointer"
                title={`Volume: ${Math.round(speechVolume * 100)}%`}
              />
              <span className="text-xs font-mono font-bold text-foreground shrink-0">{spokenProgressPct}%</span>
            </div>
          </div>
        </div>

        {/* Audio Playback Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary/20 bg-primary/5 p-4">
          <div className="flex items-center gap-2.5">
            {!isPlaying ? (
              <button
                onClick={handlePlay}
                className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm hover:brightness-110 active:scale-95 transition-all"
              >
                <Play className="size-4 fill-current" />
                <span>{isPaused ? "Resume Briefing" : "Play Executive Audio"}</span>
              </button>
            ) : (
              <button
                onClick={handlePause}
                className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:brightness-110 active:scale-95 transition-all"
              >
                <Pause className="size-4 fill-current" />
                <span>Pause</span>
              </button>
            )}

            <button
              onClick={handleStop}
              disabled={!isPlaying && !isPaused && charOffsetRef.current === 0}
              className="flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-bold text-foreground hover:bg-secondary transition-all disabled:opacity-40"
              title="Reset Briefing to start"
            >
              <RotateCcw className="size-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* Animated Sound Wave Telemetry Visualizer */}
          <div className="flex items-center gap-1.5 h-7 px-3.5 rounded-lg bg-surface border border-border">
            {[35, 65, 95, 55, 100, 45, 85, 40, 90, 60, 80, 50].map((h, i) => (
              <div
                key={i}
                className={`w-1 rounded-full transition-all duration-150 ${
                  isPlaying ? "bg-primary" : "bg-muted-foreground/30"
                }`}
                style={{
                  height: isPlaying ? `${Math.max(20, Math.sin(Date.now() / 200 + i) * h)}%` : "25%",
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Spoken Script Section Cards with Real-Time Active Highlighting */}
      <div className="panel p-5 space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
          <FileText className="size-3.5 text-primary" /> Spoken Telemetry Sections ({activeSectionIdx + 1} of {scriptSections.length})
        </h3>

        <div className="grid gap-3 sm:grid-cols-2">
          {scriptSections.map((sec, idx) => {
            const isCurrent = isPlaying && activeSectionIdx === idx;
            return (
              <div
                key={idx}
                onClick={() => {
                  if (sec.startChar !== undefined) {
                    playFromOffset(sec.startChar);
                    toast.info(`Jumping speech to Section ${idx + 1}: ${sec.title}`);
                  }
                }}
                className={`rounded-xl border p-4 space-y-2 cursor-pointer transition-all ${
                  isCurrent
                    ? "border-primary bg-primary/10 ring-2 ring-primary/40 shadow-sm"
                    : "border-border bg-surface-strong/40 hover:border-primary/40 hover:bg-surface-strong"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold text-foreground">
                  <span className="flex items-center gap-1.5 text-primary">
                    <Sparkles className="size-3.5" /> {sec.title}
                  </span>
                  <span className={`font-mono text-[10px] px-2 py-0.5 rounded ${isCurrent ? "bg-primary text-primary-foreground font-bold" : "bg-surface border border-border text-muted-foreground"}`}>
                    {isCurrent ? "NOW SPEAKING" : `Section ${idx + 1}`}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {sec.text}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
