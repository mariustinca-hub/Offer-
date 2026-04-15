import { useState, useRef, useCallback } from "react";

const COLORS = {
  bg: "#0a0e1a",
  surface: "#111827",
  card: "#1a2235",
  border: "#1e2d45",
  accent: "#00d4aa",
  accentDim: "#00d4aa22",
  accentSoft: "#00d4aa66",
  gold: "#f5a623",
  silver: "#c0c8d8",
  bronze: "#cd7f32",
  text: "#e2e8f0",
  muted: "#64748b",
  danger: "#ef4444",
  success: "#10b981",
};

const rankColors = [COLORS.gold, COLORS.silver, COLORS.bronze];
const rankLabels = ["🥇 Locul 1", "🥈 Locul 2", "🥉 Locul 3"];
const rankBg = ["#f5a62318", "#c0c8d818", "#cd7f3218"];

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function analyzeOffer(file) {
  const base64 = await fileToBase64(file);
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "document",
              source: { type: "base64", media_type: "application/pdf", data: base64 },
            },
            {
              type: "text",
              text: `Analizează această ofertă comercială și extrage exact următoarele informații. Răspunde DOAR cu un obiect JSON valid, fără text suplimentar, fără backticks:
{
  "companie": "numele companiei ofertante",
  "tip_produs": "descriere scurtă a produsului/serviciului (max 60 caractere)",
  "pret_fara_tva": număr_EUR (fără simbol, doar cifra ca număr),
  "pret_cu_tva": număr_EUR (fără simbol, doar cifra ca număr, sau null dacă nu e specificat),
  "termen_valabilitate": "termenul de valabilitate al ofertei sau 'Nespecificat'",
  "moneda": "EUR sau RON"
}
Dacă TVA-ul nu este menționat explicit, calculează-l adăugând 19% la prețul fără TVA.`,
            },
          ],
        },
      ],
    }),
  });
  const data = await response.json();
  const text = data.content?.map((i) => i.text || "").join("") || "";
  const clean = text.replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(clean);
  parsed.filename = file.name;
  return parsed;
}

function UploadZone({ onFiles, loading }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef();

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragging(false);
      const files = Array.from(e.dataTransfer.files).filter((f) => f.type === "application/pdf");
      if (files.length) onFiles(files);
    },
    [onFiles]
  );

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => !loading && inputRef.current?.click()}
      style={{
        border: `2px dashed ${dragging ? COLORS.accent : COLORS.border}`,
        borderRadius: 16,
        padding: "48px 32px",
        textAlign: "center",
        cursor: loading ? "not-allowed" : "pointer",
        background: dragging ? COLORS.accentDim : "transparent",
        transition: "all 0.2s",
        opacity: loading ? 0.6 : 1,
      }}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".pdf"
        style={{ display: "none" }}
        onChange={(e) => onFiles(Array.from(e.target.files))}
      />
      <div style={{ fontSize: 48, marginBottom: 16 }}>📄</div>
      <div style={{ color: COLORS.accent, fontFamily: "'DM Mono', monospace", fontSize: 16, fontWeight: 600, marginBottom: 8 }}>
        {loading ? "Se analizează ofertele..." : "Încarcă ofertele PDF"}
      </div>
      <div style={{ color: COLORS.muted, fontSize: 13 }}>
        Drag & drop sau click — acceptă mai multe fișiere PDF simultan
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <span style={{
      display: "inline-block",
      width: 14,
      height: 14,
      border: `2px solid ${COLORS.accentSoft}`,
      borderTopColor: COLORS.accent,
      borderRadius: "50%",
      animation: "spin 0.7s linear infinite",
    }} />
  );
}

function OfferCard({ offer, rank, isTop }) {
  const rColor = rankColors[rank] || COLORS.text;
  const rBg = rankBg[rank] || "transparent";

  return (
    <div style={{
      background: COLORS.card,
      border: `1px solid ${isTop ? COLORS.accent : COLORS.border}`,
      borderRadius: 14,
      padding: "24px 28px",
      position: "relative",
      boxShadow: isTop ? `0 0 24px ${COLORS.accentDim}` : "none",
      transition: "transform 0.2s",
    }}>
      {rank < 3 && (
        <div style={{
          position: "absolute",
          top: -12,
          left: 20,
          background: rColor,
          color: "#000",
          fontFamily: "'DM Mono', monospace",
          fontSize: 11,
          fontWeight: 700,
          padding: "3px 12px",
          borderRadius: 20,
          letterSpacing: "0.05em",
        }}>
          {rankLabels[rank]}
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{
            color: COLORS.accent,
            fontFamily: "'DM Mono', monospace",
            fontSize: 11,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            marginBottom: 6,
            opacity: 0.8,
          }}>
            {offer.filename}
          </div>
          <div style={{
            color: COLORS.text,
            fontSize: 20,
            fontWeight: 700,
            fontFamily: "'Syne', sans-serif",
            marginBottom: 4,
          }}>
            {offer.companie}
          </div>
          <div style={{
            color: COLORS.muted,
            fontSize: 13,
            fontFamily: "'DM Mono', monospace",
          }}>
            {offer.tip_produs}
          </div>
        </div>
        <div style={{ textAlign: "right", minWidth: 160 }}>
          <div style={{
            color: rColor,
            fontSize: 26,
            fontWeight: 800,
            fontFamily: "'Syne', sans-serif",
            lineHeight: 1,
          }}>
            {offer.pret_fara_tva?.toLocaleString("ro-RO", { minimumFractionDigits: 2 })} {offer.moneda || "EUR"}
          </div>
          <div style={{ color: COLORS.muted, fontSize: 11, marginTop: 2, fontFamily: "'DM Mono', monospace" }}>
            fără TVA
          </div>
          {offer.pret_cu_tva && (
            <div style={{ color: COLORS.silver, fontSize: 14, marginTop: 6, fontFamily: "'DM Mono', monospace" }}>
              {offer.pret_cu_tva?.toLocaleString("ro-RO", { minimumFractionDigits: 2 })} cu TVA
            </div>
          )}
        </div>
      </div>

      <div style={{
        marginTop: 16,
        paddingTop: 16,
        borderTop: `1px solid ${COLORS.border}`,
        display: "flex",
        gap: 24,
        fontSize: 12,
        color: COLORS.muted,
        fontFamily: "'DM Mono', monospace",
      }}>
        <span>⏱ Valabilitate: <span style={{ color: COLORS.text }}>{offer.termen_valabilitate}</span></span>
      </div>
    </div>
  );
}

function ComparisonBar({ offers }) {
  if (!offers.length) return null;
  const min = Math.min(...offers.map((o) => o.pret_fara_tva));
  const max = Math.max(...offers.map((o) => o.pret_fara_tva));
  const range = max - min || 1;

  return (
    <div style={{
      background: COLORS.card,
      border: `1px solid ${COLORS.border}`,
      borderRadius: 14,
      padding: "24px 28px",
      marginBottom: 28,
    }}>
      <div style={{
        color: COLORS.muted,
        fontFamily: "'DM Mono', monospace",
        fontSize: 11,
        letterSpacing: "0.12em",
        textTransform: "uppercase",
        marginBottom: 20,
      }}>
        Comparație vizuală — preț fără TVA
      </div>
      {offers.map((o, i) => {
        const pct = ((o.pret_fara_tva - min) / range) * 60 + 40;
        const savings = o.pret_fara_tva - min;
        return (
          <div key={i} style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ color: COLORS.text, fontSize: 13, fontFamily: "'DM Mono', monospace" }}>
                {o.companie}
              </span>
              <span style={{
                color: savings === 0 ? COLORS.accent : COLORS.muted,
                fontSize: 12,
                fontFamily: "'DM Mono', monospace",
              }}>
                {savings === 0 ? "✓ CEL MAI AVANTAJOS" : `+${savings.toLocaleString("ro-RO", { maximumFractionDigits: 0 })} EUR`}
              </span>
            </div>
            <div style={{ background: COLORS.border, borderRadius: 4, height: 8, overflow: "hidden" }}>
              <div style={{
                width: `${pct}%`,
                height: "100%",
                background: savings === 0
                  ? `linear-gradient(90deg, ${COLORS.accent}, ${COLORS.accentSoft})`
                  : `linear-gradient(90deg, ${rankColors[i] || COLORS.muted}, transparent)`,
                borderRadius: 4,
                transition: "width 0.6s ease",
              }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function OfferAnalyzer() {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState([]);
  const [processing, setProcessing] = useState([]);

  const sorted = [...offers].sort((a, b) => a.pret_fara_tva - b.pret_fara_tva);

  const handleFiles = async (files) => {
    setLoading(true);
    setErrors([]);
    const names = files.map((f) => f.name);
    setProcessing(names);

    const results = [];
    const errs = [];
    for (const file of files) {
      try {
        const result = await analyzeOffer(file);
        results.push(result);
      } catch (e) {
        errs.push(`${file.name}: ${e.message}`);
      }
    }

    setOffers((prev) => {
      const existing = prev.map((o) => o.filename);
      const newOnes = results.filter((r) => !existing.includes(r.filename));
      return [...prev, ...newOnes];
    });
    setErrors(errs);
    setProcessing([]);
    setLoading(false);
  };

  const removeOffer = (filename) => {
    setOffers((prev) => prev.filter((o) => o.filename !== filename));
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Mono:wght@400;500&display=swap');
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: ${COLORS.bg}; }
      `}</style>

      <div style={{
        minHeight: "100vh",
        background: COLORS.bg,
        color: COLORS.text,
        fontFamily: "'Syne', sans-serif",
        padding: "40px 24px",
        maxWidth: 860,
        margin: "0 auto",
      }}>
        {/* Header */}
        <div style={{ marginBottom: 40 }}>
          <div style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            background: COLORS.accentDim,
            border: `1px solid ${COLORS.accentSoft}`,
            borderRadius: 20,
            padding: "4px 14px",
            marginBottom: 16,
          }}>
            <span style={{ color: COLORS.accent, fontSize: 11, fontFamily: "'DM Mono', monospace", letterSpacing: "0.1em" }}>
              ⚡ BESS OFFER ANALYZER
            </span>
          </div>
          <h1 style={{
            fontSize: "clamp(28px, 5vw, 42px)",
            fontWeight: 800,
            lineHeight: 1.1,
            marginBottom: 10,
            background: `linear-gradient(135deg, ${COLORS.text} 60%, ${COLORS.accent})`,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}>
            Analiză Oferte
            <br />Furnizori BESS
          </h1>
          <p style={{ color: COLORS.muted, fontSize: 14, fontFamily: "'DM Mono', monospace" }}>
            Încarcă ofertele PDF · Extragere automată · Clasament după preț
          </p>
        </div>

        {/* Upload Zone */}
        <div style={{ marginBottom: 32 }}>
          <UploadZone onFiles={handleFiles} loading={loading} />
        </div>

        {/* Processing status */}
        {processing.length > 0 && (
          <div style={{
            background: COLORS.card,
            border: `1px solid ${COLORS.border}`,
            borderRadius: 12,
            padding: "16px 20px",
            marginBottom: 24,
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}>
            {processing.map((name, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: COLORS.muted, fontFamily: "'DM Mono', monospace" }}>
                <Spinner />
                <span>Analizez <span style={{ color: COLORS.text }}>{name}</span>...</span>
              </div>
            ))}
          </div>
        )}

        {/* Errors */}
        {errors.length > 0 && (
          <div style={{
            background: "#ef444418",
            border: `1px solid ${COLORS.danger}`,
            borderRadius: 12,
            padding: "16px 20px",
            marginBottom: 24,
          }}>
            {errors.map((e, i) => (
              <div key={i} style={{ color: COLORS.danger, fontSize: 12, fontFamily: "'DM Mono', monospace" }}>⚠ {e}</div>
            ))}
          </div>
        )}

        {/* Results */}
        {sorted.length > 0 && (
          <div style={{ animation: "fadeIn 0.4s ease" }}>
            {/* Summary strip */}
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 12,
              marginBottom: 28,
            }}>
              {[
                { label: "Oferte analizate", value: sorted.length },
                { label: "Cel mai mic preț", value: `${sorted[0]?.pret_fara_tva?.toLocaleString("ro-RO", { maximumFractionDigits: 0 })} EUR` },
                { label: "Diferență min-max", value: sorted.length > 1 ? `${(sorted[sorted.length - 1]?.pret_fara_tva - sorted[0]?.pret_fara_tva).toLocaleString("ro-RO", { maximumFractionDigits: 0 })} EUR` : "—" },
              ].map((item, i) => (
                <div key={i} style={{
                  background: COLORS.card,
                  border: `1px solid ${COLORS.border}`,
                  borderRadius: 10,
                  padding: "14px 16px",
                  textAlign: "center",
                }}>
                  <div style={{ color: COLORS.accent, fontSize: 20, fontWeight: 700, marginBottom: 4 }}>{item.value}</div>
                  <div style={{ color: COLORS.muted, fontSize: 11, fontFamily: "'DM Mono', monospace" }}>{item.label}</div>
                </div>
              ))}
            </div>

            {/* Comparison bar */}
            <ComparisonBar offers={sorted} />

            {/* Cards */}
            <div style={{
              color: COLORS.muted,
              fontFamily: "'DM Mono', monospace",
              fontSize: 11,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              marginBottom: 16,
            }}>
              Top {sorted.length} — Clasament după preț (fără TVA)
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {sorted.map((offer, i) => (
                <div key={offer.filename} style={{ position: "relative" }}>
                  <OfferCard offer={offer} rank={i} isTop={i === 0} />
                  <button
                    onClick={() => removeOffer(offer.filename)}
                    style={{
                      position: "absolute",
                      top: 12,
                      right: 12,
                      background: "transparent",
                      border: "none",
                      color: COLORS.muted,
                      cursor: "pointer",
                      fontSize: 16,
                      padding: 4,
                      opacity: 0.5,
                    }}
                    title="Elimină oferta"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            <div style={{
              marginTop: 32,
              padding: "16px 20px",
              background: COLORS.card,
              border: `1px solid ${COLORS.border}`,
              borderRadius: 12,
              fontSize: 12,
              color: COLORS.muted,
              fontFamily: "'DM Mono', monospace",
              textAlign: "center",
            }}>
              💡 Poți încărca oferte suplimentare — vor fi adăugate automat în clasament
            </div>
          </div>
        )}
      </div>
    </>
  );
}
